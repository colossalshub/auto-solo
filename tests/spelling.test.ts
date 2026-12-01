import { describe, expect, it } from 'vitest';
import { rootButtonLabel, scaleById, spell } from '../src/music';

function spelled(root: number, scaleId: string): string[] {
  const scale = scaleById(scaleId);
  const { names } = spell(root, scale.iv);
  return scale.iv.map((interval) => names[(root + interval) % 12]!);
}

describe('spell', () => {
  it('uses each letter once for D Dorian', () => {
    expect(spell(2, scaleById('dorian').iv).root).toBe('D');
    expect(spelled(2, 'dorian')).toEqual(['D', 'E', 'F', 'G', 'A', 'B', 'C']);
  });

  it('flats the flat keys and sharps the sharp keys', () => {
    expect(spelled(5, 'major')).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
    expect(spelled(3, 'major')).toEqual(['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D']);
    expect(spelled(6, 'major')).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#']);
  });

  it('spells A harmonic minor with a raised seventh', () => {
    expect(spelled(9, 'harmonic')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G#']);
  });

  it('spells C Locrian from C with flats', () => {
    expect(spelled(0, 'locrian')).toEqual(['C', 'Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb']);
  });

  it('uses sharp names for A minor pentatonic', () => {
    expect(spell(9, scaleById('minpent').iv).root).toBe('A');
    expect(spelled(9, 'minpent')).toEqual(['A', 'C', 'D', 'E', 'G']);
  });

  it('labels accidental roots with both spellings', () => {
    expect(rootButtonLabel(0)).toBe('C');
    expect(rootButtonLabel(6)).toBe('F#/Gb');
    expect(rootButtonLabel(10)).toBe('A#/Bb');
  });
});
