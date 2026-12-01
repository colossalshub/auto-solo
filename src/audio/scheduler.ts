/** Lookahead transport: 25ms timer, about 150ms of steps queued on the audio clock. */
import { click, hat, kick, snare } from './drums';
import { applyMix, audioContext, beginSession, currentSession, endSession, ensureAudio, leadGraph, noiseBuffer } from './engine';
import { leadNote, pluck } from './plucks';
import {
  buildPool,
  chordPitchClasses,
  genChunk,
  mod,
  scaleById,
  soloPitchClasses,
  visibleSet,
  voicing,
  type FretPosition,
  type Motif,
  type SoloEvent,
} from '../music';
import { useAppStore, type AppState } from '../store';
import { clearScheduledVisuals, clearTab, scheduleVisual } from '../ui/highlight';

const STRUM: readonly (readonly [number, 'd' | 'u', number])[] = [
  [0, 'd', 1],
  [2, 'd', 0.8],
  [3, 'u', 0.55],
  [5, 'u', 0.55],
  [6, 'd', 0.8],
  [7, 'u', 0.5],
];

interface PlacedNote extends SoloEvent {
  s: number;
  f: number;
  key: string;
}

let timer: number | null = null;
let nextTime = 0;
let stepIndex = 0;
let chunk: Map<number, PlacedNote> | null = null;
let lastIdx: number | null = null;
let lastPos: FretPosition | null = null;
let motif: Motif | null = null;

function choosePos(list: readonly FretPosition[], last: FretPosition | null): FretPosition {
  if (!last) return list[Math.floor(Math.random() * list.length)]!;
  let best = list[0]!;
  let bestCost = 1e9;
  for (const position of list) {
    const cost = Math.abs(position.f - last.f) + 0.6 * Math.abs(position.s - last.s) + Math.random() * 0.5;
    if (cost < bestCost) {
      bestCost = cost;
      best = position;
    }
  }
  return best;
}

function computePool(state: AppState): { pool: number[]; byMidi: Map<number, FretPosition[]> } {
  const scale = scaleById(state.scale);
  const options = {
    root: state.root,
    iv: scale.iv,
    pos: state.npsPos,
    start: state.posStart,
    min: state.rangeMin,
    max: state.rangeMax,
  };
  const allowed = soloPitchClasses(state.root, scale, state.soloUse);
  const full = state.view === 'full';
  let visible = visibleSet(state.view, options);
  let pool = buildPool(visible, allowed, full ? 52 : 0, full ? 79 : 127);
  if (pool.length < 5) {
    visible = visibleSet('full', options);
    pool = buildPool(visible, allowed, 52, 79);
  }
  const byMidi = new Map<number, FretPosition[]>();
  const inPool = new Set(pool);
  for (const position of visible) {
    if (!inPool.has(position.midi)) continue;
    const list = byMidi.get(position.midi);
    if (list) list.push(position);
    else byMidi.set(position.midi, [position]);
  }
  return { pool, byMidi };
}

function makeChunk(state: AppState, chordIndex: number, isLast: boolean): Map<number, PlacedNote> {
  const by = new Map<number, PlacedNote>();
  const chord = state.chords[chordIndex];
  if (!chord) return by;
  const { pool, byMidi } = computePool(state);
  if (pool.length < 2) return by;
  const generated = genChunk({
    pool,
    chordPcs: chordPitchClasses(chord),
    tonicPc: state.root,
    beats: state.bpc,
    prevIdx: lastIdx,
    isLast,
    density: state.density,
    rng: Math.random,
    motif,
  });
  lastIdx = generated.lastIdx;
  motif = generated.motif;
  for (const event of generated.events) {
    const places = byMidi.get(event.midi);
    if (!places?.length) continue;
    const position = choosePos(places, lastPos);
    lastPos = position;
    by.set(event.slot, { ...event, s: position.s, f: position.f, key: `${position.s}-${position.f}` });
  }
  return by;
}

function playSolo(state: AppState, event: PlacedNote, time: number, eighth: number): void {
  const duration = event.dur * eighth * (event.ring ? 1 : 0.94);
  const showSolo = state.mode === 'auto';
  const context = audioContext();
  const graph = currentSession();
  if (showSolo && state.cLead && context && graph) {
    leadNote(context, graph.lead, event.midi, time, duration, event.vel, event.ring);
  }
  if (!showSolo && !state.hints) return;
  scheduleVisual(time, { type: 'on', key: event.key, kind: showSolo ? 'solo' : 'hint' });
  scheduleVisual(time + duration, { type: 'off', key: event.key, ring: event.ring && showSolo });
  scheduleVisual(time, { type: 'tab', s: event.s, f: event.f });
}

function doStep(i: number, time: number): void {
  const state = useAppStore.getState();
  const context = audioContext();
  const graph = currentSession();
  if (!context || !graph) return;
  const eighth = 60 / state.bpm / 2;
  if (i < 0) {
    if (i % 2 === 0) {
      click(context, graph.click, time, i === -8);
      scheduleVisual(time, { type: 'count', n: (i + 8) / 2 + 1 });
    }
    return;
  }
  const eighthsPerChord = state.bpc * 2;
  const loop = state.chords.length * eighthsPerChord;
  if (!loop) return;
  const local = i % loop;
  const chordIndex = Math.floor(local / eighthsPerChord);
  const eighthInChord = local % eighthsPerChord;
  const chord = state.chords[chordIndex];
  if (!chord) return;
  if (eighthInChord === 0) {
    scheduleVisual(time, { type: 'chord', ci: chordIndex });
    chunk = makeChunk(state, chordIndex, chordIndex === state.chords.length - 1);
    if (i === 0) scheduleVisual(time, { type: 'status', text: 'Playing' });
  }
  if (i % 2 === 0) {
    scheduleVisual(time, { type: 'beat', n: (i / 2) % 4 });
    if (state.cClick) click(context, graph.click, time, (i / 2) % 4 === 0);
  }
  const slot = eighthInChord % 8;
  if (state.cDrums) {
    const noise = noiseBuffer();
    hat(context, noise, graph.drum, time, slot % 2 === 0 ? 0.3 : 0.16);
    if (slot === 0 || slot === 4) kick(context, graph.drum, time, 0.9);
    if (slot === 2 || slot === 6) snare(context, noise, graph.drum, time, 0.55);
  }
  if (state.cChords) {
    const hit = STRUM.find((item) => item[0] === slot);
    if (hit) {
      let notes = voicing(chord);
      if (hit[1] === 'u') notes = notes.slice(-4).reverse();
      notes.forEach((midi, index) => {
        pluck(context, graph.chord, midi, time + index * 0.012, eighth * 1.6, 0.32 * hit[2], 0.25);
      });
    }
  }
  if (state.cBass && slot % 2 === 0) {
    const rootMidi = 28 + mod(chord.pc - 4, 12);
    pluck(context, graph.bass, rootMidi, time, eighth * 1.8, slot === 0 ? 0.9 : 0.6, 0.15);
  }
  const solo = chunk?.get(eighthInChord);
  if (solo) playSolo(state, solo, time, eighth);
}

function tick(): void {
  const context = audioContext();
  if (!context) return;
  while (nextTime < context.currentTime + 0.15) {
    doStep(stepIndex, nextTime);
    nextTime += 60 / useAppStore.getState().bpm / 2;
    stepIndex += 1;
  }
}

function startPlayback(): void {
  const state = useAppStore.getState();
  if (!state.chords.length || timer !== null) return;
  ensureAudio();
  beginSession();
  applyMix(mixFrom(state));
  lastIdx = null;
  lastPos = null;
  motif = null;
  chunk = null;
  stepIndex = state.countIn ? -8 : 0;
  const context = audioContext();
  if (!context) return;
  nextTime = context.currentTime + 0.12;
  clearTab();
  useAppStore.setState(state.countIn ? { playing: true } : { playing: true, status: 'Playing' });
  timer = window.setInterval(tick, 25);
  tick();
}

export function stopPlayback(): void {
  if (!useAppStore.getState().playing && timer === null) return;
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  endSession();
  clearScheduledVisuals();
  useAppStore.setState({ playing: false, cur: -1, status: 'Ready' });
}

export function togglePlayback(): void {
  if (useAppStore.getState().playing) stopPlayback();
  else startPlayback();
}

function mixFrom(state: AppState) {
  return { lead: state.vLead, chords: state.vChords, bass: state.vBass, drums: state.vDrums, click: state.vClick };
}

export function previewFret(midi: number, key: string): void {
  const state = useAppStore.getState();
  const context = ensureAudio();
  applyMix(mixFrom(state));
  const graph = leadGraph();
  const time = context.currentTime + 0.01;
  if (state.cLead) leadNote(context, graph.lead, midi, time, 0.5, 0.9, true);
  scheduleVisual(time, { type: 'on', key, kind: 'solo' });
  scheduleVisual(time + 0.5, { type: 'off', key, ring: true });
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    stopPlayback();
  });
}
