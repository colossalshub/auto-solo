import { describe, expect, it } from 'vitest';
import { chordPitchClasses, parseChord, parseProgression, voicing } from '../src/music';

describe('parseChord', () => {
  it('reads triads, sevenths, sus, dim, and extensions', () => {
    expect(parseChord('C')).toMatchObject({ name: 'C', pc: 0, ints: [0, 4, 7], minor: false });
    expect(parseChord('em')).toMatchObject({ name: 'Em', pc: 4, ints: [0, 3, 7], minor: true });
    expect(parseChord('F#m')).toMatchObject({ name: 'F#m', pc: 6, ints: [0, 3, 7], minor: true });
    expect(parseChord('Bb')).toMatchObject({ name: 'Bb', pc: 10, ints: [0, 4, 7], minor: false });
    expect(parseChord('B♭m')).toMatchObject({ name: 'Bbm', pc: 10, ints: [0, 3, 7], minor: true });
    expect(parseChord('A7')).toMatchObject({ name: 'A7', pc: 9, ints: [0, 4, 7, 10], minor: false });
    expect(parseChord('Gmaj7')).toMatchObject({ name: 'Gmaj7', pc: 7, ints: [0, 4, 7, 11] });
    expect(parseChord('CM7')).toMatchObject({ name: 'CM7', pc: 0, ints: [0, 4, 7, 11] });
    expect(parseChord('Dm7')).toMatchObject({ name: 'Dm7', pc: 2, ints: [0, 3, 7, 10], minor: true });
    expect(parseChord('Bdim')).toMatchObject({ name: 'Bdim', pc: 11, ints: [0, 3, 6], minor: true });
    expect(parseChord('Bm7b5')).toMatchObject({ name: 'Bm7b5', pc: 11, ints: [0, 3, 6, 10], minor: true });
    expect(parseChord('Dsus')).toMatchObject({ name: 'Dsus', pc: 2, ints: [0, 5, 7], minor: false });
    expect(parseChord('Dsus4')).toMatchObject({ name: 'Dsus4', pc: 2, ints: [0, 5, 7] });
    expect(parseChord('Asus2')).toMatchObject({ name: 'Asus2', pc: 9, ints: [0, 2, 7] });
    expect(parseChord('Cadd9')).toMatchObject({ name: 'Cadd9', pc: 0, ints: [0, 4, 7, 14] });
    expect(parseChord('G9')).toMatchObject({ name: 'G9', pc: 7, ints: [0, 4, 7, 10, 14] });
  });

  it('ignores a slash bass note', () => {
    expect(parseChord('D/F#')).toMatchObject({ name: 'D', pc: 2, ints: [0, 4, 7] });
    expect(parseChord('Cmaj7/G')).toMatchObject({ name: 'Cmaj7', pc: 0, ints: [0, 4, 7, 11] });
    expect(parseChord('Am/G')).toMatchObject({ name: 'Am', pc: 9, ints: [0, 3, 7], minor: true });
  });

  it('rejects tokens that are not chords', () => {
    expect(parseChord('H7')).toBeNull();
    expect(parseChord('Cxyz')).toBeNull();
    expect(parseChord('C2')).toBeNull();
    expect(parseChord('')).toBeNull();
  });

  it('wraps chord tones into pitch classes, including the ninth of an add9', () => {
    const add9 = parseChord('Cadd9');
    expect(add9).not.toBeNull();
    expect([...chordPitchClasses(add9!)]).toEqual([0, 4, 7, 2]);
  });
});

describe('parseProgression', () => {
  it('splits spaces, dashes, commas, and arrows', () => {
    expect(parseProgression('C-Em-G-D').chords.map((chord) => chord.name)).toEqual(['C', 'Em', 'G', 'D']);
    expect(parseProgression('Am F C G').chords.map((chord) => chord.name)).toEqual(['Am', 'F', 'C', 'G']);
    expect(parseProgression('A7, D7, E7').chords.map((chord) => chord.name)).toEqual(['A7', 'D7', 'E7']);
    expect(parseProgression('C | F → G').chords.map((chord) => chord.name)).toEqual(['C', 'F', 'G']);
  });

  it('keeps readable chords and reports the rest', () => {
    const parsed = parseProgression('C H7 G notachord');
    expect(parsed.chords.map((chord) => chord.name)).toEqual(['C', 'G']);
    expect(parsed.bad).toEqual(['H7', 'notachord']);
  });

  it('returns nothing useful for an empty box', () => {
    expect(parseProgression('   ')).toEqual({ chords: [], bad: [] });
  });
});

describe('voicing', () => {
  it('builds a short chord near the open position', () => {
    const chord = parseChord('C');
    expect(chord).not.toBeNull();
    const notes = voicing(chord!);
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.length).toBeLessThanOrEqual(6);
    expect(notes).toEqual([...notes].sort((a, b) => a - b));
    expect(new Set(notes).size).toBe(notes.length);
  });
});
