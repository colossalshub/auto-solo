import { create } from 'zustand';
import { applyMix } from './audio/engine';
import {
  detectScale,
  parseProgression,
  scaleById,
  tonicTriad,
  type Chord,
  type Density,
  type FretboardView,
  type ScaleDetection,
  type ScaleId,
  type SoloNoteSet,
  SCALE_IDS,
  FRETS,
} from './music';

const STORAGE_KEY = 'autosolo.v1';

export type PlayMode = 'auto' | 'along';
export type LabelMode = 'notes' | 'deg';
export type BeatsPerChord = 2 | 4 | 8;

export interface AppState {
  root: number;
  scale: ScaleId;
  auto: boolean;
  view: FretboardView;
  npsPos: number;
  posStart: number;
  rangeMin: number;
  rangeMax: number;
  labels: LabelMode;
  chordsText: string;
  chords: Chord[];
  bad: string[];
  fallback: boolean;
  det: ScaleDetection | null;
  bpc: BeatsPerChord;
  bpm: number;
  mode: PlayMode;
  hints: boolean;
  soloUse: SoloNoteSet;
  density: Density;
  cLead: boolean;
  cChords: boolean;
  cBass: boolean;
  cDrums: boolean;
  cClick: boolean;
  vLead: number;
  vChords: number;
  vBass: number;
  vDrums: number;
  vClick: number;
  countIn: boolean;
  playing: boolean;
  cur: number;
  status: string;
  setChordsText: (text: string) => void;
  usePreset: (text: string) => void;
  toggleAuto: () => void;
  setRoot: (root: number) => void;
  setScale: (scale: ScaleId) => void;
  setView: (view: FretboardView) => void;
  setNpsPos: (pos: number) => void;
  setPosStart: (fret: number) => void;
  setRange: (edge: 'min' | 'max', fret: number) => void;
  setLabels: (labels: LabelMode) => void;
  setBpm: (value: unknown) => void;
  setBpc: (bpc: BeatsPerChord) => void;
  setMode: (mode: PlayMode) => void;
  setSoloUse: (soloUse: SoloNoteSet) => void;
  setDensity: (density: Density) => void;
  setSound: (key: SoundKey, on: boolean) => void;
  setVolume: (key: VolumeKey, value: unknown) => void;
  toggleChip: (index: number) => void;
  setCur: (index: number) => void;
  setStatus: (status: string) => void;
}

type SoundKey = 'hints' | 'cLead' | 'cChords' | 'cBass' | 'cDrums' | 'cClick' | 'countIn';
type VolumeKey = 'vLead' | 'vChords' | 'vBass' | 'vDrums' | 'vClick';

export function clampVolume(value: unknown): number {
  const rounded = Math.round(Number(value));
  if (!Number.isFinite(rounded)) return 100;
  return Math.max(0, Math.min(100, rounded));
}

const DEFAULTS = {
  root: 9,
  scale: 'minor' as ScaleId,
  auto: true,
  view: 'full' as FretboardView,
  npsPos: 1,
  posStart: 5,
  rangeMin: 0,
  rangeMax: 12,
  labels: 'notes' as LabelMode,
  chordsText: 'Am F C G',
  bpc: 4 as BeatsPerChord,
  bpm: 90,
  mode: 'auto' as PlayMode,
  hints: true,
  soloUse: 'pent' as SoloNoteSet,
  density: 'medium' as Density,
  cLead: true,
  cChords: true,
  cBass: true,
  cDrums: true,
  cClick: false,
  vLead: 100,
  vChords: 100,
  vBass: 100,
  vDrums: 100,
  vClick: 100,
  countIn: true,
};

export function clampBpm(value: unknown): number {
  const rounded = Math.round(Number(value));
  const bpm = rounded || 90;
  return Math.max(40, Math.min(220, bpm));
}

function clampFret(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

function clampNps(scale: ScaleId, pos: number): number {
  return pos > scaleById(scale).iv.length ? 1 : pos;
}

function isScaleId(value: unknown): value is ScaleId {
  return typeof value === 'string' && SCALE_IDS.some((id) => id === value);
}

function pickBpc(value: unknown): BeatsPerChord {
  const n = typeof value === 'number' ? value : Number(value);
  return n === 2 || n === 4 || n === 8 ? n : 4;
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

interface SavedShape {
  chordsText?: unknown;
  bpm?: unknown;
  bpc?: unknown;
  mode?: unknown;
  hints?: unknown;
  soloUse?: unknown;
  density?: unknown;
  labels?: unknown;
  cLead?: unknown;
  cChords?: unknown;
  cBass?: unknown;
  cDrums?: unknown;
  cClick?: unknown;
  vLead?: unknown;
  vChords?: unknown;
  vBass?: unknown;
  vDrums?: unknown;
  vClick?: unknown;
  countIn?: unknown;
  auto?: unknown;
  root?: unknown;
  scale?: unknown;
}

function loadSaved(): Partial<typeof DEFAULTS> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SavedShape | null;
    if (!parsed || typeof parsed !== 'object') return {};
    const saved = parsed;
    const next: Partial<typeof DEFAULTS> = {};
    if (typeof saved.chordsText === 'string') next.chordsText = saved.chordsText;
    if (saved.bpm !== undefined) next.bpm = clampBpm(saved.bpm);
    if (saved.bpc !== undefined) next.bpc = pickBpc(saved.bpc);
    if (saved.mode === 'auto' || saved.mode === 'along') next.mode = saved.mode;
    if (saved.soloUse === 'pent' || saved.soloUse === 'full') next.soloUse = saved.soloUse;
    if (saved.density === 'relaxed' || saved.density === 'medium' || saved.density === 'busy') {
      next.density = saved.density;
    }
    if (saved.labels === 'notes' || saved.labels === 'deg') next.labels = saved.labels;
    if (isScaleId(saved.scale)) next.scale = saved.scale;
    if (typeof saved.root === 'number' && saved.root >= 0 && saved.root < 12) next.root = saved.root;
    next.hints = pickBool(saved.hints, DEFAULTS.hints);
    next.cLead = pickBool(saved.cLead, DEFAULTS.cLead);
    next.cChords = pickBool(saved.cChords, DEFAULTS.cChords);
    next.cBass = pickBool(saved.cBass, DEFAULTS.cBass);
    next.cDrums = pickBool(saved.cDrums, DEFAULTS.cDrums);
    next.cClick = pickBool(saved.cClick, DEFAULTS.cClick);
    if (saved.vLead !== undefined) next.vLead = clampVolume(saved.vLead);
    if (saved.vChords !== undefined) next.vChords = clampVolume(saved.vChords);
    if (saved.vBass !== undefined) next.vBass = clampVolume(saved.vBass);
    if (saved.vDrums !== undefined) next.vDrums = clampVolume(saved.vDrums);
    if (saved.vClick !== undefined) next.vClick = clampVolume(saved.vClick);
    next.countIn = pickBool(saved.countIn, DEFAULTS.countIn);
    next.auto = pickBool(saved.auto, DEFAULTS.auto);
    return next;
  } catch {
    return {};
  }
}

function persist(state: AppState): void {
  const payload = {
    chordsText: state.chordsText,
    bpm: state.bpm,
    bpc: state.bpc,
    mode: state.mode,
    hints: state.hints,
    soloUse: state.soloUse,
    density: state.density,
    labels: state.labels,
    cLead: state.cLead,
    cChords: state.cChords,
    cBass: state.cBass,
    cDrums: state.cDrums,
    cClick: state.cClick,
    vLead: state.vLead,
    vChords: state.vChords,
    vBass: state.vBass,
    vDrums: state.vDrums,
    vClick: state.vClick,
    countIn: state.countIn,
    auto: state.auto,
    root: state.root,
    scale: state.scale,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* private browsing */
  }
}

interface ProgressionPatch {
  chordsText: string;
  chords: Chord[];
  bad: string[];
  fallback: boolean;
  det: ScaleDetection | null;
  root: number;
  scale: ScaleId;
  npsPos: number;
  cur: number;
}

function resolveProgression(
  text: string,
  current: Pick<AppState, 'auto' | 'root' | 'scale' | 'npsPos' | 'cur'>,
): ProgressionPatch {
  const parsed = parseProgression(text);
  let chords = parsed.chords;
  let fallback = false;
  let det: ScaleDetection | null = null;
  let root = current.root;
  let scale = current.scale;
  if (!chords.length) {
    fallback = true;
    chords = [tonicTriad(root, scaleById(scale).iv)];
  } else {
    det = detectScale(chords);
    if (current.auto && det) {
      root = det.root;
      scale = det.scale;
    }
  }
  const cur = current.cur >= chords.length ? -1 : current.cur;
  return {
    chordsText: text,
    chords,
    bad: parsed.bad,
    fallback,
    det,
    root,
    scale,
    npsPos: clampNps(scale, current.npsPos),
    cur,
  };
}

const loaded = { ...DEFAULTS, ...loadSaved() };
const initialProgression = resolveProgression(loaded.chordsText, {
  auto: loaded.auto,
  root: loaded.root,
  scale: loaded.scale,
  npsPos: loaded.npsPos,
  cur: 0,
});

export const useAppStore = create<AppState>((set, get) => ({
  ...loaded,
  ...initialProgression,
  playing: false,
  status: 'Ready',

  setChordsText: (text) => {
    set(resolveProgression(text, get()));
    persist(get());
  },

  usePreset: (text) => {
    set({ auto: true });
    set(resolveProgression(text, get()));
    persist(get());
  },

  toggleAuto: () => {
    const { auto, det, npsPos } = get();
    if (!auto && det) {
      set({
        auto: true,
        root: det.root,
        scale: det.scale,
        npsPos: clampNps(det.scale, npsPos),
      });
    } else {
      set({ auto: !auto });
    }
    persist(get());
  },

  setRoot: (root) => {
    set({ root, auto: false });
    persist(get());
  },

  setScale: (scale) => {
    set({ scale, auto: false, npsPos: clampNps(scale, get().npsPos) });
    persist(get());
  },

  setView: (view) => set({ view }),

  setNpsPos: (pos) => set({ npsPos: pos }),

  setPosStart: (fret) => set({ posStart: clampFret(fret, 13) }),

  setRange: (edge, fret) => {
    let min = get().rangeMin;
    let max = get().rangeMax;
    if (edge === 'min') min = clampFret(fret, FRETS);
    else max = clampFret(fret, FRETS);
    if (min > max) {
      if (edge === 'min') max = min;
      else min = max;
    }
    set({ rangeMin: min, rangeMax: max });
  },

  setLabels: (labels) => {
    set({ labels });
    persist(get());
  },

  setBpm: (value) => {
    set({ bpm: clampBpm(value) });
    persist(get());
  },

  setBpc: (bpc) => {
    set({ bpc });
    persist(get());
  },

  setMode: (mode) => {
    set({ mode });
    persist(get());
  },

  setSoloUse: (soloUse) => {
    set({ soloUse });
    persist(get());
  },

  setDensity: (density) => {
    set({ density });
    persist(get());
  },

  setSound: (key, on) => {
    set({ [key]: on });
    persist(get());
  },

  setVolume: (key, value) => {
    set({ [key]: clampVolume(value) });
    const next = get();
    persist(next);
    applyMix({ lead: next.vLead, chords: next.vChords, bass: next.vBass, drums: next.vDrums, click: next.vClick });
  },

  toggleChip: (index) => {
    const { playing, cur } = get();
    if (playing) return;
    set({ cur: cur === index ? -1 : index });
  },

  setCur: (index) => set({ cur: index }),

  setStatus: (status) => set({ status }),
}));
