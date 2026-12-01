# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Self-taught guitarists who already know chords and scales. They open Auto Solo as a practice rig, not a lesson. The usual scene is a desk or a lap, guitar in hand, often with a YouTube track in another tab, and the page stays open for the whole session.

## Product Purpose

Auto Solo shows a chosen scale on the fretboard, takes a typed chord progression and tempo, and either plays a generated solo over a synthesized backing track or stays silent so the player can play along while chord tones and suggested notes light up. Success is a loop they can run without leaving the page: hear a solo that stays inside the current fretboard view, or play over that loop (or over a YouTube track with the app's own sounds muted) while the beat and the notes stay visible.

## Positioning

The generated solo is limited to the fretboard view the player has open, and the same screen can mute its chords, bass, and drums so the highlights and the beat stay locked to a track playing somewhere else. A fretboard chart and a generic backing-track app do not both do that.

## Operating Context

One browser page, left open beside the guitar. The usual loop is set the root and scale (or let detection choose), type the chords, set the tempo by slider, number, or tap, then Play. Sound starts only after Play or a tapped fretboard note. Tempo, chords, scale, and the sound switches persist in this browser. Play-along is often used with the app's backing sounds off and a YouTube track in another tab. The last notes played appear as tab.

## Capabilities and Constraints

The redesign keeps every current control and its behavior. Only arrangement and appearance change.

- Fretboard with 11 scales, 12 roots, and labels as note names or scale degrees.
- Four views: Full, 3-NPS (2-NPS for pentatonic and blues), Position, and Range. The generated solo stays inside the view.
- Chord input such as `C-Em-G-D`, `Am F C G`, and `A7 D7 E7`, plus sus, dim, m7b5, maj7, and add9. A slash bass is ignored. Unreadable tokens are reported.
- Scale detection: major or minor by how well the chord tones fit, and a blues scale when the progression is mostly dominant 7ths. Detection can be turned off so root and scale stay manual.
- Auto solo: synthesized chords, bass, and drums, plus a solo on an eighth-note grid. Play along: the solo is silent, chord tones glow, and suggested notes light up when hints are on.
- Sound switches for chords, bass, drums, click, count-in, and hints. Tempo is 40–220. Beats per chord are 2, 4, or 8. Solo note set and density stay as they are.
- Tab of the last notes played.
- A single static page. `dist/` deploys to a static host and needs no redirect rules.

Out of this version, and not added by the redesign: per-chord scale changes, bends, slides, and hammer-ons in the generated solo, importing a pasted chord chart, and sharing a progression as a link.

## Brand Commitments

The name is Auto Solo. The redesign must feel modern and must not look like a generic AI-generated interface. The visual world itself is decided in the design work, not here.

## Evidence on Hand

README.md states the product, the commands, and what this version excludes. The running app is the React 19, Zustand, and Vite code in `src/`, with Web Audio in `src/audio`. `prototype/index.html` is the original single-file version. There are no testimonials, prices, customer names, or marketing claims. Do not invent them.

## Product Principles

1. This is a practice rig. The player already knows chords and scales, so the screen does not teach theory they did not ask for.
2. The fretboard and Play lead the session. The other controls exist to set up the next loop.
3. Every current control stays reachable and keeps its behavior.
4. The page stays open beside the guitar and often beside another tab, and it has to stay readable and operable there.
5. A new look does not add modulation, articulations, chart import, or share links.
