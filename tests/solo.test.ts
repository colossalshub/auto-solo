import { describe, expect, it } from 'vitest';
import {
  buildPool,
  genChunk,
  scaleById,
  scalePitchClasses,
  soloPitchClasses,
  visibleSet,
  type Density,
  type FretboardView,
  type Motif,
} from '../src/music';
import { mulberry32 } from './rng';

describe('genChunk', () => {
  it('only plays notes from the pool, and every note has a positive duration', () => {
    const densities: Density[] = ['relaxed', 'medium', 'busy'];
    const beats = [2, 4, 8];
    const setups: { scale: string; root: number; view: FretboardView; use: 'pent' | 'full' }[] = [
      { scale: 'major', root: 0, view: 'full', use: 'full' },
      { scale: 'minor', root: 9, view: 'nps', use: 'pent' },
      { scale: 'minpent', root: 4, view: 'pos', use: 'full' },
      { scale: 'blues', root: 9, view: 'range', use: 'pent' },
      { scale: 'dorian', root: 2, view: 'full', use: 'pent' },
      { scale: 'harmonic', root: 9, view: 'nps', use: 'full' },
    ];

    for (const setup of setups) {
      const scale = scaleById(setup.scale);
      const view = {
        root: setup.root,
        iv: scale.iv,
        pos: 1,
        start: 5,
        min: 3,
        max: 12,
      };
      const allowed = soloPitchClasses(setup.root, scale, setup.use);
      let pool = buildPool(visibleSet(setup.view, view), allowed, setup.view === 'full' ? 52 : 0, setup.view === 'full' ? 79 : 127);
      if (pool.length < 5) {
        pool = buildPool(visibleSet('full', view), scalePitchClasses(setup.root, scale.iv), 52, 79);
      }
      expect(pool.length).toBeGreaterThanOrEqual(5);

      for (let seed = 1; seed <= 24; seed++) {
        const rng = mulberry32(seed * 1000 + setup.root + beats[seed % beats.length]!);
        let prevIdx: number | null = null;
        let motif: Motif | null = null;
        const chordTones = new Set(pool.filter((_, index) => index % 2 === 0).map((midi) => midi % 12));

        for (let step = 0; step < 4; step++) {
          const result = genChunk({
            pool,
            chordPcs: chordTones,
            tonicPc: setup.root,
            beats: beats[seed % beats.length]!,
            prevIdx,
            isLast: step === 3,
            density: densities[seed % densities.length]!,
            rng,
            motif,
          });

          expect(result.events.length).toBeGreaterThan(0);
          const poolSet = new Set(pool);
          for (const event of result.events) {
            expect(poolSet.has(event.midi)).toBe(true);
            expect(event.midi).toBe(pool[event.idx]);
            expect(event.dur).toBeGreaterThan(0);
            expect(event.dur).toBeLessThanOrEqual(8);
            expect(Number.isFinite(event.vel)).toBe(true);
          }
          expect(result.lastIdx).toBe(result.events[result.events.length - 1]!.idx);
          expect(result.motif.slots).toHaveLength(result.events.length);
          expect(result.motif.deltas).toHaveLength(result.events.length);
          prevIdx = result.lastIdx;
          motif = result.motif;
        }
      }
    }
  });
});
