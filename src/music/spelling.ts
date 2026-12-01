/**
 * Note spelling. Seven-note scales use one letter each (D Dorian is D E F G A B C).
 * Shorter scales use the key's sharp or flat names.
 */
import {
  FLAT_NAMES,
  isMinorCollection,
  LETTER_PC,
  LETTERS,
  mod,
  SHARP_NAMES,
} from './scales';

export interface Spelling {
  /** Pitch class to name, for notes that belong to the scale. */
  names: Record<number, string>;
  /** Spelled root, such as "F#" or "Bb". */
  root: string;
}

/**
 * Prefer flats for the flat side of the circle, sharps otherwise.
 * Minor keys use their own flat list (D minor is flat; D major is sharp).
 * Pitch class 10 as a minor root is spelled Bb, not A#.
 */
export function rootName(pc: number, intervals: readonly number[]): string {
  const minor = isMinorCollection(intervals);
  if (minor) return pc === 10 ? 'Bb' : SHARP_NAMES[pc]!;
  return [1, 3, 8, 10].includes(pc) ? FLAT_NAMES[pc]! : SHARP_NAMES[pc]!;
}

export function spell(rootPc: number, intervals: readonly number[]): Spelling {
  const root = rootName(rootPc, intervals);
  const names: Record<number, string> = {};
  const minor = isMinorCollection(intervals);
  const flat = minor ? [2, 7, 0, 5, 10].includes(rootPc) : [5, 10, 3, 8, 1].includes(rootPc);

  if (intervals.length === 7) {
    const letterIndex = LETTERS.indexOf(root[0] as (typeof LETTERS)[number]);
    intervals.forEach((step, degree) => {
      const letter = (letterIndex + degree) % 7;
      const pc = mod(rootPc + step, 12);
      const accidental = mod(pc - LETTER_PC[letter]! + 6, 12) - 6;
      names[pc] =
        Math.abs(accidental) > 1
          ? flat
            ? FLAT_NAMES[pc]!
            : SHARP_NAMES[pc]!
          : LETTERS[letter]! + (accidental === 1 ? '#' : accidental === -1 ? 'b' : '');
    });
  } else {
    intervals.forEach((step) => {
      const pc = mod(rootPc + step, 12);
      names[pc] = flat ? FLAT_NAMES[pc]! : SHARP_NAMES[pc]!;
    });
    names[rootPc] = root;
  }

  return { names, root };
}

/** Root-picker label. Accidentals show both spellings, for example "F#/Gb". */
export function rootButtonLabel(pc: number): string {
  const sharp = SHARP_NAMES[pc]!;
  const flat = FLAT_NAMES[pc]!;
  return [1, 3, 6, 8, 10].includes(pc) ? `${sharp}/${flat}` : sharp;
}

/** Name for a pitch class that may sit outside the spelled scale. */
export function fallbackNoteName(pc: number, rootSpelling: string): string {
  const names = rootSpelling.includes('b') ? FLAT_NAMES : SHARP_NAMES;
  return names[mod(pc, 12)]!;
}
