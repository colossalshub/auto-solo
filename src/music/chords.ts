/** Chord parsing. Slash bass notes are ignored. No DOM and no audio. */
import { isMinorCollection, LETTER_PC, LETTERS, mod } from './scales';
import { rootName } from './spelling';

export interface Chord {
  name: string;
  /** Root pitch class, 0–11. */
  pc: number;
  /** Intervals above the root. 14 is a ninth, kept unwrapped so voicing can place it. */
  ints: number[];
  minor: boolean;
}

const QUALITIES: readonly (readonly [string, readonly number[]])[] = [
  ['', [0, 4, 7]],
  ['maj', [0, 4, 7]],
  ['M', [0, 4, 7]],
  ['m', [0, 3, 7]],
  ['min', [0, 3, 7]],
  ['7', [0, 4, 7, 10]],
  ['maj7', [0, 4, 7, 11]],
  ['M7', [0, 4, 7, 11]],
  ['m7', [0, 3, 7, 10]],
  ['min7', [0, 3, 7, 10]],
  ['dim', [0, 3, 6]],
  ['dim7', [0, 3, 6, 9]],
  ['m7b5', [0, 3, 6, 10]],
  ['sus2', [0, 2, 7]],
  ['sus4', [0, 5, 7]],
  ['sus', [0, 5, 7]],
  ['5', [0, 7]],
  ['aug', [0, 4, 8]],
  ['+', [0, 4, 8]],
  ['6', [0, 4, 7, 9]],
  ['m6', [0, 3, 7, 9]],
  ['9', [0, 4, 7, 10, 14]],
  ['add9', [0, 4, 7, 14]],
  ['m9', [0, 3, 7, 10, 14]],
  ['maj9', [0, 4, 7, 11, 14]],
  ['7sus4', [0, 5, 7, 10]],
];

const CHORD_PATTERN = /^([A-Ga-g])([#b♯♭]?)([^/]*)(?:\/([A-Ga-g][#b♯♭]?))?$/;

export function parseChord(raw: string): Chord | null {
  const match = raw.trim().match(CHORD_PATTERN);
  if (!match) return null;

  const letter = match[1]!.toUpperCase();
  const accidental = match[2] ?? '';
  const quality = match[3] ?? '';
  let pc: number = LETTER_PC[LETTERS.indexOf(letter as (typeof LETTERS)[number])]!;
  if (accidental === '#' || accidental === '♯') pc += 1;
  else if (accidental === 'b' || accidental === '♭') pc -= 1;
  pc = mod(pc, 12);

  const hit = QUALITIES.find((entry) => entry[0] === quality);
  if (!hit) return null;

  const printed =
    accidental === '♯' ? '#' : accidental === '♭' ? 'b' : accidental;
  const intervals = hit[1];
  return {
    name: letter + printed + quality,
    pc,
    ints: intervals.slice(),
    minor: intervals.includes(3) && !intervals.includes(4),
  };
}

export function parseProgression(text: string): { chords: Chord[]; bad: string[] } {
  const chords: Chord[] = [];
  const bad: string[] = [];
  text
    .split(/[\s,;|>→\-–—]+/)
    .filter(Boolean)
    .forEach((token) => {
      const chord = parseChord(token);
      if (chord) chords.push(chord);
      else bad.push(token);
    });
  return { chords, bad };
}

export function chordPitchClasses(chord: Chord): Set<number> {
  return new Set(chord.ints.map((interval) => mod(chord.pc + interval, 12)));
}

/** Close guitar-range voicing used by the backing strum. Lowest note sits near E2. */
export function voicing(chord: Chord): number[] {
  const base = 40 + mod(chord.pc - 4, 12);
  const fifth = chord.ints.find((interval) => interval === 6 || interval === 7 || interval === 8);
  const out = [base];
  if (fifth !== undefined) out.push(base + fifth);
  out.push(base + 12);
  chord.ints
    .filter((interval) => interval !== 0 && interval !== fifth)
    .sort((a, b) => a - b)
    .forEach((interval) => out.push(base + 12 + (interval >= 12 ? interval - 12 : interval)));
  return [...new Set(out)].sort((a, b) => a - b).slice(0, 6);
}

/** Home triad of a scale, used when the progression box is empty. */
export function tonicTriad(root: number, intervals: readonly number[]): Chord {
  const minor = isMinorCollection(intervals);
  return {
    name: rootName(root, intervals) + (minor ? 'm' : ''),
    pc: root,
    ints: minor ? [0, 3, 7] : [0, 4, 7],
    minor,
  };
}
