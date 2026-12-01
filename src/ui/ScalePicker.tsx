import { SCALES, rootButtonLabel, scaleById, spell, DEGREE_LABELS, mod, type ScaleId } from '../music';
import { useAppStore } from '../store';
import { ViewControls } from './ViewControls';

export function ScaleSummary() {
  const root = useAppStore((state) => state.root);
  const scaleId = useAppStore((state) => state.scale);
  const scale = scaleById(scaleId);
  const spelling = spell(root, scale.iv);
  const notes = scale.iv.map((interval) => spelling.names[mod(root + interval, 12)] ?? '').join(', ');
  const degrees = scale.iv.map((interval) => DEGREE_LABELS[interval] ?? '').join(', ');

  return (
    <section className="scalehead" aria-live="polite">
      <h2>
        {spelling.root} {scale.name}
      </h2>
      <dl className="facts">
        <div>
          <dt>Notes</dt>
          <dd>{notes}</dd>
        </div>
        <div>
          <dt>Degrees</dt>
          <dd>{degrees}</dd>
        </div>
        {scale.syn ? (
          <div>
            <dt>Also called</dt>
            <dd>{scale.syn}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

export function ScalePicker() {
  const root = useAppStore((state) => state.root);
  const scaleId = useAppStore((state) => state.scale);
  const setRoot = useAppStore((state) => state.setRoot);
  const setScale = useAppStore((state) => state.setScale);

  return (
    <section className="setgroup picker" aria-labelledby="neck-settings">
      <h3 id="neck-settings">Neck</h3>
      <p className="hr" id="root-label">Root</p>
      <div className="seg roots" role="group" aria-labelledby="root-label">
        {Array.from({ length: 12 }, (_, pc) => (
          <button key={pc} type="button" aria-pressed={root === pc} onClick={() => setRoot(pc)}>
            {rootButtonLabel(pc)}
          </button>
        ))}
      </div>
      <p className="hr" id="scale-label">Scale</p>
      <div className="seg scales" role="group" aria-labelledby="scale-label">
        {SCALES.map((scale) => (
          <button
            key={scale.id}
            type="button"
            aria-pressed={scaleId === scale.id}
            onClick={() => setScale(scale.id as ScaleId)}
          >
            {scale.name}
          </button>
        ))}
      </div>
      <ViewControls />
    </section>
  );
}
