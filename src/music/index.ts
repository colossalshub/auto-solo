export {
  DEGREE_LABELS,
  FLAT_NAMES,
  FRETS,
  LETTER_PC,
  LETTERS,
  OPEN,
  SCALE_IDS,
  SCALES,
  SHARP_NAMES,
  isMinorCollection,
  mod,
  scaleById,
  scalePitchClasses,
} from './scales';
export type { Scale, ScaleId } from './scales';

export { fallbackNoteName, rootButtonLabel, rootName, spell } from './spelling';
export type { Spelling } from './spelling';

export { chordPitchClasses, parseChord, parseProgression, tonicTriad, voicing } from './chords';
export type { Chord } from './chords';

export { detectScale } from './detect';
export type { ScaleDetection } from './detect';

export { buildPool, notesPerString, npsPositions, visibleSet } from './positions';
export type { FretboardView, FretPosition, ViewOptions } from './positions';

export { genChunk, soloPitchClasses } from './solo';
export type { Density, GenChunkOptions, GenChunkResult, Motif, SoloEvent, SoloNoteSet } from './solo';
