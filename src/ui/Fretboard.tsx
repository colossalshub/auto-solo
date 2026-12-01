import { useLayoutEffect, type KeyboardEvent, type MouseEvent } from 'react';
import { previewFret } from '../audio/scheduler';
import {
  DEGREE_LABELS,
  FRETS,
  OPEN,
  fallbackNoteName,
  mod,
  scaleById,
  scalePitchClasses,
  soloPitchClasses,
  spell,
  visibleSet,
} from '../music';
import { useAppStore } from '../store';
import { bindBoard, paintEnergy } from './highlight';

const BOARD_W = 1180;
const BOARD_H = 262;
const NUT_X = 66;
const BOARD_LEN = 1090;
const TOP = 28;
const GAP = 36;
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'] as const;
const SPOKEN_STRINGS = ['low E', 'A', 'D', 'G', 'B', 'high E'] as const;

const POSITIONS = OPEN.flatMap((open, stringIndex) =>
  Array.from({ length: FRETS + 1 }, (_, fret) => ({ s: stringIndex, f: fret, midi: open + fret })),
);

function fretX(fret: number): number {
  return NUT_X + (BOARD_LEN * (1 - 2 ** (-fret / 12))) / (1 - 2 ** (-FRETS / 12));
}

function centerX(fret: number): number {
  return fret === 0 ? NUT_X - 26 : (fretX(fret - 1) + fretX(fret)) / 2;
}

function playFrom(group: SVGGElement): void {
  if (group.style.display === 'none') return;
  const key = group.dataset.key;
  const midi = Number(group.dataset.midi);
  if (!key || Number.isNaN(midi)) return;
  previewFret(midi, key);
}

export function Fretboard() {
  const root = useAppStore((state) => state.root);
  const scaleId = useAppStore((state) => state.scale);
  const view = useAppStore((state) => state.view);
  const npsPos = useAppStore((state) => state.npsPos);
  const posStart = useAppStore((state) => state.posStart);
  const rangeMin = useAppStore((state) => state.rangeMin);
  const rangeMax = useAppStore((state) => state.rangeMax);
  const labels = useAppStore((state) => state.labels);
  const soloUse = useAppStore((state) => state.soloUse);
  const chords = useAppStore((state) => state.chords);
  const cur = useAppStore((state) => state.cur);
  const setLabels = useAppStore((state) => state.setLabels);

  useLayoutEffect(() => {
    const board = document.getElementById('board');
    bindBoard(board);
    return () => bindBoard(null);
  }, []);

  useLayoutEffect(() => {
    paintEnergy();
  });

  const scale = scaleById(scaleId);
  const spelling = spell(root, scale.iv);
  const visible = new Set(
    visibleSet(view, { root, iv: scale.iv, pos: npsPos, start: posStart, min: rangeMin, max: rangeMax }).map(
      (note) => `${note.s}-${note.f}`,
    ),
  );
  const solo = soloPitchClasses(root, scale, soloUse);
  const inScale = scalePitchClasses(root, scale.iv);
  const current = cur >= 0 ? chords[cur] : undefined;
  const chordTones = new Set(current ? current.ints.map((interval) => mod(current.pc + interval, 12)) : []);
  const showDim = soloUse === 'pent' && scale.pent !== null;

  function onBoardClick(event: MouseEvent<SVGSVGElement>) {
    const group = (event.target as Element).closest('.n');
    if (group instanceof SVGGElement) playFrom(group);
  }

  function onNoteKey(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    playFrom(event.currentTarget);
  }

  return (
    <section className="boardcard" aria-label="Guitar fretboard">
      <div className="boardscroll">
        <svg id="board" viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} preserveAspectRatio="xMidYMin meet" role="group" aria-label="Fretboard showing the scale notes" onClick={onBoardClick}>
          <rect className="bd" x={NUT_X} y={TOP - 18} width={BOARD_LEN} height={GAP * 5 + 36} />
          {[3, 5, 7, 9, 15, 17].map((fret) => (
            <circle key={fret} className="inl" cx={centerX(fret)} cy={TOP + GAP * 2.5} r={3.2} />
          ))}
          {[1.5, 3.5].map((row) => (
            <circle key={row} className="inl" cx={centerX(12)} cy={TOP + GAP * row} r={3.2} />
          ))}
          {Array.from({ length: FRETS }, (_, index) => index + 1).map((fret) => (
            <line key={fret} className="fl" x1={fretX(fret)} x2={fretX(fret)} y1={TOP - 18} y2={TOP + GAP * 5 + 18} />
          ))}
          <rect className="nut" x={NUT_X - 6} y={TOP - 18} width={7} height={GAP * 5 + 36} />
          {STRING_NAMES.map((name, row) => {
            const stringIndex = 5 - row;
            const y = TOP + row * GAP;
            return (
              <g key={name + row}>
                <line className="st" x1={NUT_X - 44} x2={NUT_X + BOARD_LEN} y1={y} y2={y} strokeWidth={(1 + row * 0.32).toFixed(2)} />
                <text className="sn" x={14} y={y}>
                  {STRING_NAMES[stringIndex]}
                </text>
              </g>
            );
          })}
          {Array.from({ length: FRETS + 1 }, (_, fret) => (
            <g key={fret} className="fn">
              <rect x={centerX(fret) - 17} y={BOARD_H - 34} width={34} height={22} rx={2} />
              <text x={centerX(fret)} y={BOARD_H - 23}>
                {fret}
              </text>
            </g>
          ))}
          {POSITIONS.map((position) => {
            const key = `${position.s}-${position.f}`;
            const show = visible.has(key) && inScale.has(position.midi % 12);
            const pc = position.midi % 12;
            const name = spelling.names[pc] ?? fallbackNoteName(pc, spelling.root);
            const label = labels === 'deg' ? (DEGREE_LABELS[mod(pc - root, 12)] ?? '') : name;
            const row = 5 - position.s;
            const classes = ['n', show && pc === root ? 'root' : '', show && !solo.has(pc) ? 'dim' : '', show && chordTones.has(pc) ? 'chord' : '']
              .filter(Boolean)
              .join(' ');
            return (
              <g
                key={key}
                className={classes}
                data-key={key}
                data-midi={position.midi}
                transform={`translate(${centerX(position.f)} ${TOP + row * GAP})`}
                style={show ? undefined : { display: 'none' }}
                role="button"
                tabIndex={show ? 0 : -1}
                aria-hidden={show ? undefined : true}
                aria-label={`${SPOKEN_STRINGS[position.s]} string, fret ${position.f}, ${label}`}
                onKeyDown={onNoteKey}
              >
                <rect className="hit" x={-18} y={-18} width={36} height={36} fill="transparent" />
                <circle className="glow" r={18} />
                <circle className="cr" r={16.8} />
                <circle className="dot" r={11.5} />
                <text>{label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="boardbar">
        <p className="scrollhint">Swipe sideways for the rest of the neck.</p>
        <ul className="legend">
          <li><i className="lg root" />Root</li>
          <li><i className="lg note" />Other scale note</li>
          <li><i className="lg ring" />In this chord</li>
          <li><i className="lg solo" />Sounding now</li>
          <li><i className="lg hint" />Suggested</li>
          {showDim ? (
            <li><i className="lg dim" />Left out of the solo</li>
          ) : null}
        </ul>
        <div className="seg" role="group" aria-label="Note labels">
          <button type="button" aria-pressed={labels === 'notes'} onClick={() => setLabels('notes')}>
            Notes
          </button>
          <button type="button" aria-pressed={labels === 'deg'} onClick={() => setLabels('deg')}>
            Degrees
          </button>
        </div>
      </div>
    </section>
  );
}
