import { describe, expect, it } from 'vitest';
import { notesPerString, npsPositions, scaleById, visibleSet } from '../src/music';

describe('npsPositions', () => {
  it('gives A minor position 1 the standard box from low E to high e', () => {
    const minor = scaleById('minor');
    const byString = [0, 1, 2, 3, 4, 5].map((stringIndex) =>
      npsPositions(9, minor.iv, 1)
        .filter((note) => note.s === stringIndex)
        .map((note) => note.f),
    );
    expect(byString).toEqual([
      [5, 7, 8],
      [5, 7, 8],
      [5, 7, 9],
      [5, 7, 9],
      [6, 8, 10],
      [7, 8, 10],
    ]);
  });

  it('uses 3 notes per string for 7-note scales and 2 for shorter ones', () => {
    expect(notesPerString(7)).toBe(3);
    expect(notesPerString(5)).toBe(2);
    expect(notesPerString(6)).toBe(2);
    const pentatonic = npsPositions(9, scaleById('minpent').iv, 1);
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      expect(pentatonic.filter((note) => note.s === stringIndex)).toHaveLength(2);
    }
  });
});

describe('visibleSet', () => {
  it('keeps a position view inside a 5-fret window', () => {
    const scale = scaleById('major');
    const notes = visibleSet('pos', { root: 0, iv: scale.iv, pos: 1, start: 5, min: 0, max: 12 });
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.every((note) => note.f >= 5 && note.f <= 9)).toBe(true);
  });

  it('keeps a range view between the min and max frets', () => {
    const scale = scaleById('minor');
    const notes = visibleSet('range', { root: 9, iv: scale.iv, pos: 1, start: 0, min: 3, max: 7 });
    expect(notes.every((note) => note.f >= 3 && note.f <= 7)).toBe(true);
  });
});
