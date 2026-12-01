import {
  chordPitchClasses,
  fallbackNoteName,
  scaleById,
  spell,
  type Chord,
  type Density,
  type SoloNoteSet,
} from '../music';
import { useAppStore, type BeatsPerChord } from '../store';

const PRESETS = [
  ['Am F C G', 'Am F C G'],
  ['C Em G D', 'C Em G D'],
  ['Em C G D', 'Em C G D'],
  ['Am Dm E Am', 'Am Dm E Am'],
  ['A7 D7 A7 E7 D7 A7', '12-bar blues'],
] as const;

function toneLabel(chord: Chord, names: Record<number, string>, rootSpelling: string): string {
  return [...chordPitchClasses(chord)].map((pc) => names[pc] ?? fallbackNoteName(pc, rootSpelling)).join(' ');
}

export function ChordInput() {
  const chordsText = useAppStore((state) => state.chordsText);
  const chords = useAppStore((state) => state.chords);
  const bad = useAppStore((state) => state.bad);
  const fallback = useAppStore((state) => state.fallback);
  const det = useAppStore((state) => state.det);
  const auto = useAppStore((state) => state.auto);
  const cur = useAppStore((state) => state.cur);
  const root = useAppStore((state) => state.root);
  const scaleId = useAppStore((state) => state.scale);
  const setChordsText = useAppStore((state) => state.setChordsText);
  const usePreset = useAppStore((state) => state.usePreset);
  const toggleAuto = useAppStore((state) => state.toggleAuto);
  const toggleChip = useAppStore((state) => state.toggleChip);

  const spelling = spell(root, scaleById(scaleId).iv);
  const message = bad.length
    ? `Couldn't read: ${bad.join(', ')}. Try names like C, Em, G7, Am7, Dsus4.`
    : fallback
      ? 'No chords yet. The solo will use the selected scale over its home chord.'
      : 'Separate chords with spaces, commas, or dashes. Click a chord to mark it on the neck.';

  let detection = '';
  if (det) {
    const found = scaleById(det.scale);
    const foundSpelling = spell(det.root, found.iv);
    detection = `Best fit: ${foundSpelling.root} ${found.name}. ${det.reason}`;
  }

  return (
    <>
      <div className="chips">
        {chords.map((chord, index) => (
          <button
            key={`${chord.name}-${index}`}
            type="button"
            className="chip"
            aria-pressed={cur === index}
            onClick={() => toggleChip(index)}
          >
            <b>{chord.name}</b>
            <small>{toneLabel(chord, spelling.names, spelling.root)}</small>
          </button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="chords">Chord progression</label>
        <input
          id="chords"
          type="text"
          value={chordsText}
          spellCheck={false}
          autoComplete="off"
          placeholder="C Em G D"
          onChange={(event) => setChordsText(event.target.value)}
        />
        <p className={bad.length ? 'msg err' : 'msg'}>{message}</p>
      </div>
      <div className="presets">
        <span>Try:</span>
        {PRESETS.map(([text, label]) => (
          <button key={text} type="button" onClick={() => usePreset(text)}>
            {label}
          </button>
        ))}
      </div>
      <div className="detect">
        <p>{detection}</p>
        {det ? (
          <button type="button" className="btn" aria-pressed={auto} onClick={toggleAuto}>
            {auto ? 'Auto scale: on' : 'Auto scale: off (use suggestion)'}
          </button>
        ) : null}
      </div>
    </>
  );
}

export function ChordOptions() {
  const bpc = useAppStore((state) => state.bpc);
  const soloUse = useAppStore((state) => state.soloUse);
  const density = useAppStore((state) => state.density);
  const cLead = useAppStore((state) => state.cLead);
  const cChords = useAppStore((state) => state.cChords);
  const cBass = useAppStore((state) => state.cBass);
  const cDrums = useAppStore((state) => state.cDrums);
  const cClick = useAppStore((state) => state.cClick);
  const vLead = useAppStore((state) => state.vLead);
  const vChords = useAppStore((state) => state.vChords);
  const vBass = useAppStore((state) => state.vBass);
  const vDrums = useAppStore((state) => state.vDrums);
  const vClick = useAppStore((state) => state.vClick);
  const countIn = useAppStore((state) => state.countIn);
  const hints = useAppStore((state) => state.hints);
  const setBpc = useAppStore((state) => state.setBpc);
  const setSoloUse = useAppStore((state) => state.setSoloUse);
  const setDensity = useAppStore((state) => state.setDensity);
  const setSound = useAppStore((state) => state.setSound);
  const setVolume = useAppStore((state) => state.setVolume);
  const voices = [
    { id: 'vLead' as const, label: 'Lead', value: vLead, sound: 'cLead' as const, on: cLead },
    { id: 'vChords' as const, label: 'Chords', value: vChords, sound: 'cChords' as const, on: cChords },
    { id: 'vBass' as const, label: 'Bass', value: vBass, sound: 'cBass' as const, on: cBass },
    { id: 'vDrums' as const, label: 'Drums', value: vDrums, sound: 'cDrums' as const, on: cDrums },
    { id: 'vClick' as const, label: 'Click', value: vClick, sound: 'cClick' as const, on: cClick },
  ];

  return (
    <>
      <section className="setgroup" aria-labelledby="loop-settings">
        <h3 id="loop-settings">Beats and solo</h3>
        <div className="opts">
          <div className="field">
            <label htmlFor="bpc">Beats per chord</label>
            <select id="bpc" value={bpc} onChange={(event) => setBpc(Number(event.target.value) as BeatsPerChord)}>
              <option value={2}>2 beats</option>
              <option value={4}>4 beats (one bar)</option>
              <option value={8}>8 beats (two bars)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="soloUse">Solo notes</label>
            <select id="soloUse" value={soloUse} onChange={(event) => setSoloUse(event.target.value as SoloNoteSet)}>
              <option value="pent">Pentatonic (safe)</option>
              <option value="full">Full scale</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="density">Solo feel</label>
            <select id="density" value={density} onChange={(event) => setDensity(event.target.value as Density)}>
              <option value="relaxed">Relaxed</option>
              <option value="medium">Medium</option>
              <option value="busy">Busy</option>
            </select>
          </div>
        </div>
      </section>
      <section className="setgroup" aria-labelledby="sound-settings">
        <h3 id="sound-settings">Sound</h3>
        <div className="voices">
          {voices.map((voice) => (
            <div className={voice.on === false ? 'voice is-off' : 'voice'} key={voice.id}>
              <label className="voice-name">
                <input
                  type="checkbox"
                  checked={voice.on}
                  onChange={(event) => setSound(voice.sound, event.target.checked)}
                />
                {voice.label}
              </label>
              <span className="voice-level">{voice.value}</span>
              <input
                id={voice.id}
                className="voice-slider"
                type="range"
                min={0}
                max={100}
                value={voice.value}
                aria-label={`${voice.label} volume`}
                aria-valuetext={`${voice.value} percent`}
                onChange={(event) => setVolume(voice.id, event.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="checks">
          <label>
            <input type="checkbox" checked={countIn} onChange={(event) => setSound('countIn', event.target.checked)} /> Count-in
          </label>
          <label>
            <input type="checkbox" checked={hints} onChange={(event) => setSound('hints', event.target.checked)} /> Show suggested notes in Play along
          </label>
        </div>
      </section>
    </>
  );
}
