import { notesPerString, scaleById, type FretboardView } from '../music';
import { useAppStore } from '../store';

const VIEWS: readonly { id: FretboardView; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'nps', label: '' },
  { id: 'pos', label: 'Position' },
  { id: 'range', label: 'Range' },
];

export function ViewControls() {
  const scaleId = useAppStore((state) => state.scale);
  const view = useAppStore((state) => state.view);
  const npsPos = useAppStore((state) => state.npsPos);
  const posStart = useAppStore((state) => state.posStart);
  const rangeMin = useAppStore((state) => state.rangeMin);
  const rangeMax = useAppStore((state) => state.rangeMax);
  const setView = useAppStore((state) => state.setView);
  const setNpsPos = useAppStore((state) => state.setNpsPos);
  const setPosStart = useAppStore((state) => state.setPosStart);
  const setRange = useAppStore((state) => state.setRange);
  const count = scaleById(scaleId).iv.length;
  const perString = notesPerString(count);
  const pattern = npsPos > count ? 1 : npsPos;

  return (
    <>
      <p className="hr">Fretboard view</p>
      <div className="viewrow">
        <div className="seg" role="group" aria-label="Fretboard view">
          {VIEWS.map((item) => (
            <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)}>
              {item.id === 'nps' ? `${perString}-NPS` : item.label}
            </button>
          ))}
        </div>
        <div className="viewctl">
          {view === 'nps' ? (
            <>
              <span>Pattern</span>
              <div className="seg" role="group" aria-label="Note per string pattern">
                {Array.from({ length: count }, (_, index) => index + 1).map((pos) => (
                  <button key={pos} type="button" aria-pressed={pattern === pos} onClick={() => setNpsPos(pos)}>
                    {pos}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {view === 'pos' ? (
            <>
              <label htmlFor="posStart">Starting fret</label>
              <input
                id="posStart"
                type="range"
                min={0}
                max={13}
                value={posStart}
                onChange={(event) => setPosStart(Number(event.target.value))}
              />
              <span>Frets {posStart} to {posStart + 4}</span>
            </>
          ) : null}
          {view === 'range' ? (
            <>
              <label htmlFor="rangeMin">From fret</label>
              <input
                id="rangeMin"
                type="range"
                min={0}
                max={17}
                value={rangeMin}
                onChange={(event) => setRange('min', Number(event.target.value))}
              />
              <label htmlFor="rangeMax">To fret</label>
              <input
                id="rangeMax"
                type="range"
                min={0}
                max={17}
                value={rangeMax}
                onChange={(event) => setRange('max', Number(event.target.value))}
              />
              <span>Frets {rangeMin} to {rangeMax}</span>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
