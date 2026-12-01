import { describe, expect, it } from 'vitest';
import {
  buildPool,
  detectScale,
  genChunk,
  npsPositions,
  parseChord,
  parseProgression,
  scaleById,
  spell,
  visibleSet,
  voicing,
  type Motif,
} from '../src/music';
import { loadPrototype } from './loadPrototype';
import { mulberry32 } from './rng';

const prototype = loadPrototype();

describe('prototype fidelity', () => {
  it('matches chord parsing', () => {
    for (const token of ['C', 'Em', 'F#m', 'Bb', 'A7', 'Gmaj7', 'Bm7b5', 'Dsus4', 'Cadd9', 'D/F#', 'H7', 'Cxyz']) {
      expect(parseChord(token)).toEqual(prototype.parseChord(token));
    }
    expect(parseProgression('C-Em-G-D H7')).toEqual(prototype.parseProgression('C-Em-G-D H7'));
  });

  it('matches scale detection', () => {
    for (const text of ['C Em G D', 'Am F C G', 'A7 D7 E7', 'A7 D7', 'Em C G D', '']) {
      const ours = detectScale(parseProgression(text).chords);
      const theirs = prototype.detectScale(prototype.parseProgression(text).chords);
      expect(ours).toEqual(theirs);
    }
  });

  it('matches spelling for every scale and root', () => {
    for (const scale of prototype.SCALES) {
      for (let root = 0; root < 12; root++) {
        const ours = spell(root, scale.iv);
        const theirs = prototype.spell(root, scale.iv);
        expect(ours.root).toBe(theirs.rn);
        expect(ours.names).toEqual(theirs.names);
      }
    }
  });

  it('matches note-per-string shapes and visible notes', () => {
    const scale = scaleById('minor');
    for (let pattern = 1; pattern <= scale.iv.length; pattern++) {
      expect(npsPositions(9, scale.iv, pattern)).toEqual(prototype.npsPositions(9, scale.iv, pattern));
    }
    const options = { root: 9, iv: scale.iv, pos: 2, start: 5, min: 0, max: 12 };
    for (const view of ['full', 'nps', 'pos', 'range'] as const) {
      expect(visibleSet(view, options)).toEqual(prototype.visibleSet(view, options));
    }
  });

  it('matches voicing and solo generation, including motif reuse', () => {
    const chord = parseChord('Am');
    expect(chord).not.toBeNull();
    expect(voicing(chord!)).toEqual(prototype.voicing(chord!));

    const pool = buildPool(
      visibleSet('full', { root: 9, iv: scaleById('minor').iv, pos: 1, start: 0, min: 0, max: 17 }),
      new Set([9, 0, 4, 5, 7]),
      52,
      79,
    );
    expect(pool).toEqual(
      prototype.buildPool(
        prototype.visibleSet('full', { root: 9, iv: scaleById('minor').iv, pos: 1, start: 0, min: 0, max: 17 }),
        new Set([9, 0, 4, 5, 7]),
        52,
        79,
      ),
    );

    let prevIdx: number | null = null;
    let motif: Motif | null = null;
    for (let step = 0; step < 6; step++) {
      const shared = {
        pool,
        chordPcs: new Set([9, 0, 4]),
        tonicPc: 9,
        beats: 4,
        prevIdx,
        isLast: step === 5,
        density: 'medium' as const,
        motif,
      };
      const ours = genChunk({ ...shared, rng: mulberry32(step + 17) });
      const theirs = prototype.genChunk({ ...shared, rng: mulberry32(step + 17) });
      expect(ours).toEqual(theirs);
      prevIdx = ours.lastIdx;
      motif = ours.motif;
    }
  });
});
