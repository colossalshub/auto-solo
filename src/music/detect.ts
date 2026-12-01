/** Guess a major, minor, or blues scale from a chord progression. */
import type { Chord } from './chords';
import { chordPitchClasses } from './chords';
import { mod, scaleById } from './scales';

export interface ScaleDetection {
  root: number;
  scale: 'major' | 'minor' | 'blues';
  diat: number;
  total: number;
  reason: string;
  /** Present for major and minor guesses. Higher is a better fit. */
  score?: number;
}

export function detectScale(chords: readonly Chord[]): ScaleDetection | null {
  if (!chords.length) return null;

  const dominant = chords.filter((chord) => chord.ints.includes(4) && chord.ints.includes(10)).length;
  if (chords.length >= 3 && dominant / chords.length >= 0.6) {
    return {
      root: chords[0]!.pc,
      scale: 'blues',
      diat: dominant,
      total: chords.length,
      reason: 'These are mostly dominant 7th chords, which suit the blues scale.',
    };
  }

  let best: (ScaleDetection & { score: number }) | null = null;
  for (const id of ['major', 'minor'] as const) {
    const intervals = scaleById(id).iv;
    for (let root = 0; root < 12; root++) {
      const scaleTones = new Set(intervals.map((interval) => mod(root + interval, 12)));
      let score = 0;
      let diatonic = 0;
      chords.forEach((chord) => {
        const tones = [...chordPitchClasses(chord)];
        const fraction = tones.filter((pc) => scaleTones.has(pc)).length / tones.length;
        score += fraction;
        if (fraction === 1) {
          score += 0.3;
          diatonic += 1;
        }
      });
      const first = chords[0]!;
      const last = chords[chords.length - 1]!;
      const wantMinor = id === 'minor';
      if (first.pc === root) score += 0.2 + (first.minor === wantMinor ? 0.05 : 0);
      if (last.pc === root) score += 0.15;
      if (chords.some((chord) => chord.pc === root && chord.minor === wantMinor)) score += 0.1;
      if (!best || score > best.score + 1e-9) {
        best = { root, scale: id, score, diat: diatonic, total: chords.length, reason: '' };
      }
    }
  }

  const chosen = best!;
  chosen.reason = `${chosen.diat} of ${chosen.total} chords sit fully inside this scale.`;
  return chosen;
}
