import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

export interface PrototypeMusic {
  parseChord: (raw: string) => { name: string; pc: number; ints: number[]; minor: boolean } | null;
  parseProgression: (text: string) => { chords: PrototypeMusic['parseChord'] extends (r: string) => infer R ? Exclude<R, null>[] : never; bad: string[] };
  detectScale: (chords: readonly { pc: number; ints: number[]; minor: boolean }[]) => {
    root: number;
    scale: string;
    diat: number;
    total: number;
    reason: string;
    score?: number;
  } | null;
  spell: (rootPc: number, intervals: readonly number[]) => { names: Record<number, string>; rn: string };
  npsPositions: (root: number, intervals: readonly number[], pattern: number) => { s: number; f: number; midi: number }[];
  genChunk: (options: {
    pool: readonly number[];
    chordPcs: Set<number>;
    tonicPc: number;
    beats: number;
    prevIdx: number | null;
    isLast: boolean;
    density: string;
    rng: () => number;
    motif: { slots: number[]; deltas: number[] } | null;
  }) => { events: { slot: number; idx: number; midi: number; dur: number; vel: number; ring: boolean }[]; lastIdx: number; motif: { slots: number[]; deltas: number[] } };
  voicing: (chord: { pc: number; ints: number[] }) => number[];
  buildPool: (positions: readonly { midi: number }[], allowed: Set<number>, lo: number, hi: number) => number[];
  visibleSet: (
    view: string,
    options: { root: number; iv: readonly number[]; pos: number; start: number; min: number; max: number },
  ) => { s: number; f: number; midi: number }[];
  SCALES: readonly { id: string; iv: readonly number[] }[];
}

let cached: PrototypeMusic | null = null;

/** Run the music region from the original single-file prototype. */
export function loadPrototype(): PrototypeMusic {
  if (cached) return cached;
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  const start = html.indexOf('//#region music');
  const end = html.indexOf('//#endregion', start);
  if (start < 0 || end < 0) throw new Error('Music region not found in prototype/index.html');
  const context = createContext({});
  runInContext(`${html.slice(start, end)}\nthis.M = M;`, context);
  cached = (context as { M: PrototypeMusic }).M;
  return cached;
}
