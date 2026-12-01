/** Pure scale data. No DOM and no audio. */

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

/** Pitch class of each letter with no accidental. */
export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11] as const;

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** Scale degree labels for the chromatic steps above a root. */
export const DEGREE_LABELS: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: 'b5',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7',
};

export interface Scale {
  id: ScaleId;
  name: string;
  /** Intervals above the root, in semitones. */
  iv: readonly number[];
  syn: string;
  /** Safer pentatonic subset, or null when the scale is already pentatonic (or has no subset). */
  pent: readonly number[] | null;
}

export const SCALE_IDS = [
  'major',
  'minor',
  'minpent',
  'majpent',
  'blues',
  'dorian',
  'mixolydian',
  'phrygian',
  'lydian',
  'locrian',
  'harmonic',
] as const;

export type ScaleId = (typeof SCALE_IDS)[number];

export const SCALES: readonly Scale[] = [
  { id: 'major', name: 'Major', iv: [0, 2, 4, 5, 7, 9, 11], syn: 'Ionian', pent: [0, 2, 4, 7, 9] },
  { id: 'minor', name: 'Minor', iv: [0, 2, 3, 5, 7, 8, 10], syn: 'Natural minor, Aeolian', pent: [0, 3, 5, 7, 10] },
  { id: 'minpent', name: 'Minor Pentatonic', iv: [0, 3, 5, 7, 10], syn: '', pent: null },
  { id: 'majpent', name: 'Major Pentatonic', iv: [0, 2, 4, 7, 9], syn: '', pent: null },
  { id: 'blues', name: 'Blues', iv: [0, 3, 5, 6, 7, 10], syn: 'Minor blues', pent: [0, 3, 5, 7, 10] },
  { id: 'dorian', name: 'Dorian', iv: [0, 2, 3, 5, 7, 9, 10], syn: '', pent: [0, 3, 5, 7, 10] },
  { id: 'mixolydian', name: 'Mixolydian', iv: [0, 2, 4, 5, 7, 9, 10], syn: 'Dominant scale', pent: [0, 2, 4, 7, 9] },
  { id: 'phrygian', name: 'Phrygian', iv: [0, 1, 3, 5, 7, 8, 10], syn: '', pent: [0, 3, 5, 7, 10] },
  { id: 'lydian', name: 'Lydian', iv: [0, 2, 4, 6, 7, 9, 11], syn: '', pent: [0, 2, 4, 7, 9] },
  { id: 'locrian', name: 'Locrian', iv: [0, 1, 3, 5, 6, 8, 10], syn: '', pent: null },
  { id: 'harmonic', name: 'Harmonic Minor', iv: [0, 2, 3, 5, 7, 8, 11], syn: '', pent: null },
];

/** MIDI of the open strings, low E through high e. */
export const OPEN = [40, 45, 50, 55, 59, 64] as const;

export const FRETS = 17;

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** True when the collection has a minor third and no major third. */
export function isMinorCollection(intervals: readonly number[]): boolean {
  return intervals.includes(3) && !intervals.includes(4);
}

export function scaleById(id: string): Scale {
  return SCALES.find((scale) => scale.id === id) ?? SCALES[0]!;
}

export function scalePitchClasses(root: number, intervals: readonly number[]): Set<number> {
  return new Set(intervals.map((interval) => mod(root + interval, 12)));
}
