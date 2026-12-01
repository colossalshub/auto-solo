/** Which scale notes are on the fretboard in each view. */
import { FRETS, OPEN, scalePitchClasses } from './scales';

export interface FretPosition {
  /** 0 is the low E string, 5 is the high e string. */
  s: number;
  /** 0 is the open string. */
  f: number;
  midi: number;
}

export type FretboardView = 'full' | 'nps' | 'pos' | 'range';

export interface ViewOptions {
  root: number;
  iv: readonly number[];
  /** 1-based note-per-string pattern index. */
  pos: number;
  /** First fret of the 5-fret position window. */
  start: number;
  min: number;
  max: number;
}

/** 3 notes per string for 7-note scales, 2 for pentatonic and blues. */
export function notesPerString(intervalCount: number): number {
  return intervalCount >= 7 ? 3 : 2;
}

function notesOnString(stringIndex: number, scaleTones: ReadonlySet<number>): FretPosition[] {
  const open = OPEN[stringIndex]!;
  const notes: FretPosition[] = [];
  for (let fret = 0; fret <= FRETS; fret++) {
    const midi = open + fret;
    if (scaleTones.has(midi % 12)) notes.push({ s: stringIndex, f: fret, midi });
  }
  return notes;
}

/**
 * One diagonal note-per-string shape.
 * Pattern 1 for A minor starts at the 5th fret on the low E string.
 */
export function npsPositions(root: number, intervals: readonly number[], pattern: number): FretPosition[] {
  const scaleTones = scalePitchClasses(root, intervals);
  const perString = notesPerString(intervals.length);
  const count = intervals.length;
  const byString = OPEN.map((_, stringIndex) => notesOnString(stringIndex, scaleTones));
  const lowest = byString[0]!;

  let index = lowest.findIndex((note) => note.midi % 12 === root) + (pattern - 1);
  const anchored = lowest[index];
  if (!anchored || anchored.f > FRETS - 5) index -= count;
  if (index < 0) index += count;

  const out: FretPosition[] = [];
  let last: FretPosition | null = null;
  for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
    const notes = byString[stringIndex]!;
    const start =
      stringIndex === 0 ? index : notes.findIndex((note) => last !== null && note.midi > last.midi);
    if (start < 0) break;
    for (let step = 0; step < perString; step++) {
      const note = notes[start + step];
      if (!note) break;
      out.push(note);
    }
    const tail = out[out.length - 1];
    if (tail) last = tail;
  }
  return out;
}

export function visibleSet(view: FretboardView, options: ViewOptions): FretPosition[] {
  if (view === 'nps') return npsPositions(options.root, options.iv, options.pos);

  const scaleTones = scalePitchClasses(options.root, options.iv);
  const out: FretPosition[] = [];
  for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
    for (let fret = 0; fret <= FRETS; fret++) {
      const midi = OPEN[stringIndex]! + fret;
      if (!scaleTones.has(midi % 12)) continue;
      if (view === 'pos' && (fret < options.start || fret > options.start + 4)) continue;
      if (view === 'range' && (fret < options.min || fret > options.max)) continue;
      out.push({ s: stringIndex, f: fret, midi });
    }
  }
  return out;
}

/** Unique MIDI notes from the visible shape that belong to the solo's allowed pitch classes. */
export function buildPool(
  positions: readonly FretPosition[],
  allowed: ReadonlySet<number>,
  lowest: number,
  highest: number,
): number[] {
  const midis = new Set<number>();
  positions.forEach((position) => {
    if (allowed.has(position.midi % 12) && position.midi >= lowest && position.midi <= highest) {
      midis.add(position.midi);
    }
  });
  return [...midis].sort((a, b) => a - b);
}
