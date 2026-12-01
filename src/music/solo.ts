/**
 * Eighth-note solo chunks, one per chord.
 * The pool must contain at least one MIDI note. Callers skip chunks when it has fewer than two.
 */
import { mod, scalePitchClasses, type Scale } from './scales';

export type Density = 'relaxed' | 'medium' | 'busy';
export type SoloNoteSet = 'pent' | 'full';

export interface Motif {
  slots: number[];
  /** Index distance from the first note of the phrase. */
  deltas: number[];
}

export interface SoloEvent {
  slot: number;
  idx: number;
  midi: number;
  /** Duration in eighth-note slots. At most 8. */
  dur: number;
  vel: number;
  ring: boolean;
}

export interface GenChunkOptions {
  pool: readonly number[];
  chordPcs: ReadonlySet<number>;
  tonicPc: number;
  /** Beats in this chord. The grid is eighth notes, so the slot count is beats * 2. */
  beats: number;
  prevIdx: number | null;
  isLast: boolean;
  density: Density;
  rng: () => number;
  motif: Motif | null;
}

export interface GenChunkResult {
  events: SoloEvent[];
  lastIdx: number;
  motif: Motif;
}

const DENSITY: Record<Density, number> = { relaxed: 0.7, medium: 1, busy: 1.35 };

function pickWeighted(rng: () => number, items: readonly number[], weights: readonly number[]): number {
  let remaining = rng() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < items.length; i++) {
    remaining -= weights[i] ?? 0;
    if (remaining <= 0) return items[i]!;
  }
  return items[items.length - 1]!;
}

function nearestIndex(indexes: readonly number[], target: number): number {
  let best = indexes[0]!;
  for (const index of indexes) {
    if (Math.abs(index - target) < Math.abs(best - target)) best = index;
  }
  return best;
}

export function soloPitchClasses(root: number, scale: Scale, use: SoloNoteSet): Set<number> {
  if (use === 'pent' && scale.pent) {
    return new Set(scale.pent.map((interval) => mod(root + interval, 12)));
  }
  return scalePitchClasses(root, scale.iv);
}

export function genChunk(options: GenChunkOptions): GenChunkResult {
  const { pool, chordPcs, tonicPc, beats, isLast, density, rng, motif } = options;
  const length = pool.length;
  const slotCount = beats * 2;
  const previous =
    options.prevIdx == null ? Math.floor(length / 2) : Math.min(length - 1, Math.max(0, options.prevIdx));

  const chordToneIndexes: number[] = [];
  for (let i = 0; i < length; i++) {
    if (chordPcs.has(pool[i]! % 12)) chordToneIndexes.push(i);
  }

  const densityScale = DENSITY[density] || 1;
  let slots: number[];
  let useMotif = false;
  const motifFits =
    motif !== null && motif.slots.length > 1 && motif.slots[motif.slots.length - 1]! < slotCount;
  if (motifFits && rng() < 0.4) {
    slots = motif.slots.slice();
    useMotif = true;
  } else {
    slots = [];
    for (let slot = 0; slot < slotCount; slot++) {
      const base = slot === 0 ? 0.95 : slot % 4 === 0 ? 0.7 : slot % 2 === 0 ? 0.55 : 0.36;
      if (rng() < Math.min(0.97, base * densityScale)) slots.push(slot);
    }
    if (!slots.includes(0)) slots.unshift(0);
    if (slots.length < 2) slots.push(Math.floor(slotCount / 2));
    slots = [...new Set(slots)].sort((a, b) => a - b);
  }

  if (isLast && rng() < 0.45) {
    const shortened = slots.filter((slot) => slot < slotCount - 2);
    if (shortened.length) slots = shortened;
  }

  const startPool = chordToneIndexes.length ? chordToneIndexes : [...Array(length).keys()];
  const candidates = startPool
    .slice()
    .sort((a, b) => Math.abs(a - previous) - Math.abs(b - previous))
    .slice(0, 3);
  const start = pickWeighted(rng, candidates, [0.5, 0.3, 0.2].slice(0, candidates.length));
  const indexes = [start];

  if (useMotif && motif) {
    for (let step = 1; step < slots.length; step++) {
      indexes.push(Math.min(length - 1, Math.max(0, start + motif.deltas[step]!)));
    }
  } else {
    let direction = rng() < 0.5 ? 1 : -1;
    let cursor = start;
    for (let step = 1; step < slots.length; step++) {
      const roll = rng();
      let movement: number;
      if (roll < 0.08) movement = 0;
      else {
        const size = rng() < 0.72 ? 1 : rng() < 0.75 ? 2 : 3;
        movement = (rng() < 0.62 ? direction : -direction) * size;
      }
      let next = cursor + movement;
      if (next < 0 || next >= length) {
        next = cursor - movement;
        direction = -direction;
      }
      next = Math.min(length - 1, Math.max(0, next));
      if (slots[step]! % 4 === 0 && chordToneIndexes.length && rng() < 0.65) {
        const chordTone = nearestIndex(chordToneIndexes, next);
        if (Math.abs(chordTone - next) <= 2) next = chordTone;
      }
      if (step > 1 && next === indexes[step - 1] && next === indexes[step - 2]) {
        next = Math.min(length - 1, Math.max(0, next + direction));
      }
      indexes.push(next);
      cursor = next;
      if (rng() < 0.18) direction = -direction;
    }
  }

  if (isLast && rng() < 0.6) {
    const tonicIndexes: number[] = [];
    for (let i = 0; i < length; i++) {
      if (pool[i]! % 12 === tonicPc) tonicIndexes.push(i);
    }
    if (tonicIndexes.length) {
      indexes[indexes.length - 1] = nearestIndex(tonicIndexes, indexes[indexes.length - 1]!);
    }
  }

  const events: SoloEvent[] = slots.map((slot, step) => {
    const end = step + 1 < slots.length ? slots[step + 1]! : slotCount;
    const duration = Math.min(8, end - slot);
    const lastNote = step === slots.length - 1;
    const ring = (duration >= 3 && rng() < 0.7) || (lastNote && rng() < 0.35);
    const velocity = (slot % 4 === 0 ? 0.85 : slot % 2 === 0 ? 0.75 : 0.66) + (rng() * 0.1 - 0.05);
    const index = indexes[step]!;
    return { slot, idx: index, midi: pool[index]!, dur: duration, vel: velocity, ring };
  });

  const firstIndex = indexes[0]!;
  return {
    events,
    lastIdx: indexes[indexes.length - 1]!,
    motif: { slots: slots.slice(), deltas: indexes.map((index) => index - firstIndex) },
  };
}
