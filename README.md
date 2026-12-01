# Auto Solo

A browser app for beginner guitarists learning to improvise. Pick a scale and see it on the fretboard, type the chords and tempo of a backing track, then either hear an auto solo or play along while the app highlights the notes.

## Commands

```bash
npm install
npm run dev       # local development
npm test          # music theory tests
npm run build     # static site in dist/
npm run preview   # serve the production build
```

`dist/` is a static site. Deploy that folder to Vercel, Netlify, or Cloudflare Pages. The app is a single page, so it needs no redirect rules.

Sound starts after you press Play or tap a fretboard note. Tempo, chords, scale, and the sound switches are saved in this browser.

## What it does

- Fretboard with 11 scales, 12 roots, note names or scale degrees, and four views: Full, 3-NPS (2-NPS for pentatonic and blues), Position, and Range. The generated solo stays inside the view.
- Chord input such as `C-Em-G-D`, `Am F C G`, and `A7 D7 E7`, plus sus, dim, m7b5, maj7, and add9. A slash bass is ignored. Unreadable tokens are reported.
- Scale detection: major or minor by how well the chord tones fit, with a blues scale when the progression is mostly dominant 7ths.
- Auto solo: synthesized chords, bass, and drums, plus a solo on an eighth-note grid. Play along: the solo is silent, chord tones glow, and suggested notes light up. Turn the backing sounds off to play over a YouTube track.
- Tab of the last notes played.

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
