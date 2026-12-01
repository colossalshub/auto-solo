# Auto Solo

A browser app for beginner guitarists learning to improvise. Pick a scale and see it on the fretboard, type the chords and BPM of a backing track, then either hear an auto solo or play along while the app highlights the notes.

## Run it

Open `index.html` in any modern browser. There is no build step and no dependencies. Sound only starts after you press Play or tap a fretboard note.

## What is in it

- Fretboard with 11 scales, 12 roots, notes or scale degrees, and four views: Full, 3-NPS (2-NPS for pentatonic), Position, Range.
- Chord progression input (`C-Em-G-D`, `Am F C G`, `A7 D7 E7`), BPM slider and tap tempo, count-in.
- Automatic scale detection from the chords (major or minor key, blues for dominant 7th progressions).
- Auto solo mode: synthesized backing (chords, bass, drums) plus a generated solo that stays in the chosen scale and view.
- Play along mode: silent solo, chord tones glow, suggested notes light up in blue.
- Tab strip of the last notes played.

## Code layout

Everything lives in `index.html`:

- `//#region music` is pure logic with no DOM: chord parsing, scale detection, 3-NPS positions, solo generator (`genChunk`). Easy to unit test in Node.
- The rest is UI (SVG fretboard), Web Audio synthesis (Karplus-Strong plucks, simple drums) and the beat scheduler.

## Ideas to build next

- Split `index.html` into modules (`music.js`, `audio.js`, `ui.js`) and add tests for `genChunk`.
- Per-chord scale changes for songs that modulate or borrow chords.
- Bends, slides and hammer-ons in the generated solo.
- Import chords and tempo from a pasted chord chart.
- Save and share progressions with a link.
