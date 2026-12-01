<p align="center">
  <img src="docs/readme.png" alt="Auto Solo with A minor on the fretboard and Am F C G marked in yellow." width="100%">
</p>

# Auto Solo

A practice rig for guitarists who already know the chords. Pick a scale, type a progression, then hear a solo or play along while the neck lights up.

| Neck | Loop | Solo |
| --- | --- | --- |
| 11 scales, 12 roots, note names or degrees. Full, 3-NPS, Position, and Range. | Type `Am F C G`, `C-Em-G-D`, or `A7 D7 E7`. Sus, dim, m7b5, maj7, and add9 work. A slash bass is ignored. | A new line every time you press Play, drawn from the scale on the neck. Play along mutes it and lights chord tones. |

## Run it

```bash
npm install
npm run dev
npm test
```

Sound starts after you press Play or tap a fretboard note. Tempo, chords, scale, and the sound switches stay in this browser. Turn the backing sounds off to play over a YouTube track.

## How the solo is made

Nothing is stored. Each Play rolls a new solo from the scale notes on the fretboard view you have open.

The grid is eighth notes. For each chord, the app picks some of those slots at random, then walks through the scale. Most moves are a step up or down. Downbeats lean toward notes in the current chord, and the last chord often ends on the root. A phrase sometimes comes back over the next chord instead of a brand-new shape. Solo feel changes how many slots get a note: Relaxed, Medium, or Busy. Pentatonic (safe) stays on the pentatonic notes when the scale has them. Full scale uses every note of the scale. The line never leaves the view on screen.

Scale detection picks major or minor by how well the chord tones fit, and a blues scale when the progression is mostly dominant 7ths.

The last notes played show up as tab.

## Layout

- `src/music` is pure theory: scales, spelling, chords, detection, fretboard positions, and `genChunk`.
- `src/audio` is Web Audio: Karplus-Strong plucks, drums, and a lookahead scheduler. Each Play builds a fresh graph so Stop silences notes that were already queued.
- `src/ui` is the fretboard and controls. Note glow runs on the audio clock, outside React state.
- `prototype/index.html` is the original single-file version.

## Not in this version

- Per-chord scale changes for songs that modulate.
- Bends, slides, and hammer-ons in the generated solo.
- Importing a pasted chord chart.
- Sharing a progression as a link.
