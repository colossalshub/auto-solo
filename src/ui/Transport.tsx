import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { togglePlayback } from '../audio/scheduler';
import { useAppStore } from '../store';
import { bindBeats, paintBeats } from './highlight';

export function Transport() {
  const playing = useAppStore((state) => state.playing);
  const bpm = useAppStore((state) => state.bpm);
  const mode = useAppStore((state) => state.mode);
  const hints = useAppStore((state) => state.hints);
  const setBpm = useAppStore((state) => state.setBpm);
  const setMode = useAppStore((state) => state.setMode);
  const beatsRef = useRef<HTMLDivElement>(null);
  const taps = useRef<number[]>([]);
  const [bpmText, setBpmText] = useState(String(bpm));

  useEffect(() => setBpmText(String(bpm)), [bpm]);

  useLayoutEffect(() => {
    const nodes = beatsRef.current ? [...beatsRef.current.querySelectorAll('i')] : [];
    bindBeats(nodes);
    return () => bindBeats([]);
  }, []);

  useLayoutEffect(() => {
    paintBeats();
  });

  function tap() {
    const now = performance.now();
    const list = taps.current;
    const previous = list[list.length - 1];
    if (previous !== undefined && now - previous > 2000) list.length = 0;
    list.push(now);
    if (list.length > 1) {
      let sum = 0;
      for (let i = 1; i < list.length; i++) sum += list[i]! - list[i - 1]!;
      setBpm(60000 / (sum / (list.length - 1)));
    }
    if (list.length > 5) list.shift();
  }

  const help =
    mode === 'auto'
      ? 'The solo plays with the backing track. Each note marks the fret as it sounds.'
      : `The solo stays silent. Chord tones stay marked${
          hints ? ', and suggested notes mark in red.' : '.'
        } Turn the sounds off to play with another tab.`;

  return (
    <>
      <div className="row">
        <button type="button" className="play" aria-label={playing ? 'Stop' : 'Start'} onClick={togglePlayback}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
          )}
        </button>
        <div className="field grow tempo">
          <label htmlFor="bpm">Tempo (BPM)</label>
          <div className="bpmrow">
            <input id="bpm" type="range" min={40} max={220} value={bpm} onChange={(event) => setBpm(event.target.value)} />
            <input
              id="bpmNum"
              type="number"
              min={40}
              max={220}
              inputMode="numeric"
              value={bpmText}
              onChange={(event) => setBpmText(event.target.value)}
              onBlur={() => setBpm(bpmText)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setBpm(bpmText);
              }}
            />
            <button type="button" className="btn" onClick={tap}>
              Tap
            </button>
          </div>
        </div>
        <div className="field modefield">
          <span className="lbl">Mode</span>
          <div className="seg" role="group" aria-label="Mode">
            <button type="button" aria-pressed={mode === 'auto'} onClick={() => setMode('auto')}>
              Auto solo
            </button>
            <button type="button" aria-pressed={mode === 'along'} onClick={() => setMode('along')}>
              Play along
            </button>
          </div>
        </div>
        <div className="field beatfield">
          <span className="lbl">Beat</span>
          <div className="beats" ref={beatsRef} aria-hidden="true">
            <i /><i /><i /><i />
          </div>
        </div>
      </div>
      <p className="msg">{help}</p>
    </>
  );
}
