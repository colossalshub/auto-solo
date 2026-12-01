import { describe, expect, it } from 'vitest';
import { detectScale, parseProgression } from '../src/music';

function detect(text: string) {
  const { chords } = parseProgression(text);
  return detectScale(chords);
}

describe('detectScale', () => {
  it('hears C Em G D as G major', () => {
    const found = detect('C Em G D');
    expect(found).toMatchObject({
      root: 7,
      scale: 'major',
      diat: 4,
      total: 4,
      reason: '4 of 4 chords sit fully inside this scale.',
    });
  });

  it('hears Am F C G as A minor', () => {
    const found = detect('Am F C G');
    expect(found).toMatchObject({
      root: 9,
      scale: 'minor',
      diat: 4,
      total: 4,
      reason: '4 of 4 chords sit fully inside this scale.',
    });
  });

  it('hears a dominant-7th progression as the blues scale on the first chord', () => {
    const found = detect('A7 D7 E7');
    expect(found).toEqual({
      root: 9,
      scale: 'blues',
      diat: 3,
      total: 3,
      reason: 'These are mostly dominant 7th chords, which suit the blues scale.',
    });
  });

  it('does not call two dominant chords a blues progression', () => {
    expect(detect('A7 D7')?.scale).not.toBe('blues');
  });

  it('returns null when there are no chords', () => {
    expect(detectScale([])).toBeNull();
  });
});
