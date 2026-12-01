/** Fretboard glow, beat dots, and tab. Drawn from the audio clock, not from React state. */
import { audioClock } from '../audio/engine';
import { useAppStore } from '../store';

export type VisualEvent =
  | { type: 'on'; key: string; kind: 'solo' | 'hint' }
  | { type: 'off'; key: string; ring: boolean }
  | { type: 'chord'; ci: number }
  | { type: 'beat'; n: number }
  | { type: 'count'; n: number }
  | { type: 'tab'; s: number; f: number }
  | { type: 'status'; text: string };

type Queued = VisualEvent & { t: number };

interface Energy {
  holds: number;
  rel: number;
  tail: number;
  t0: number;
  kind: 'solo' | 'hint';
}

const queue: Queued[] = [];
const energy = new Map<string, Energy>();
const tabCols: ({ s: number; f: number } | null)[] = [];
let raf = 0;
let board: ParentNode | null = null;
let tabEl: HTMLElement | null = null;
let beatEls: HTMLElement[] = [];
let beatOn = -1;

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export function bindBoard(node: ParentNode | null): void {
  board = node;
  paintEnergy();
}

export function bindTab(node: HTMLElement | null): void {
  tabEl = node;
  paintTab();
}

export function bindBeats(nodes: HTMLElement[]): void {
  beatEls = nodes;
  paintBeats();
}

export function scheduleVisual(time: number, event: VisualEvent): void {
  queue.push({ ...event, t: time });
  wake();
}

export function clearScheduledVisuals(): void {
  queue.length = 0;
  const now = performance.now();
  energy.forEach((entry) => {
    entry.holds = 0;
    entry.rel = now;
    entry.tail = 200;
  });
  beatOn = -1;
  paintBeats();
  wake();
}

export function clearTab(): void {
  tabCols.length = 0;
  paintTab();
}

export function paintTab(): void {
  if (!tabEl) return;
  const labels = ['e', 'B', 'G', 'D', 'A', 'E'];
  const strings = [5, 4, 3, 2, 1, 0];
  const cols = tabCols.slice(-14);
  tabEl.textContent = strings
    .map((stringIndex, row) => {
      let line = `${labels[row]}|`;
      for (const col of cols) {
        if (col === null) line += '|';
        else line += col.s === stringIndex ? `${String(col.f).padStart(2, '-')}-` : '---';
      }
      return `${line}--`;
    })
    .join('\n');
}

export function paintBeats(): void {
  beatEls.forEach((element, index) => {
    if (index === beatOn) element.dataset.on = '1';
    else delete element.dataset.on;
  });
}

function noteGroup(key: string): SVGGElement | null {
  const node = board?.querySelector(`[data-key="${key}"]`);
  return node instanceof SVGGElement ? node : null;
}

function applyEnergy(key: string, entry: Energy, now: number): void {
  const group = noteGroup(key);
  const glow = group?.querySelector('.glow');
  if (!group || !(glow instanceof SVGElement)) return;
  const level =
    entry.holds > 0
      ? 0.75 + 0.25 * Math.max(0, 1 - (now - entry.t0) / 140)
      : Math.max(0, 1 - (now - entry.rel) / entry.tail);
  if (level <= 0.01) {
    glow.style.opacity = '0';
    glow.style.transform = '';
    delete group.dataset.hot;
    delete group.dataset.hint;
    energy.delete(key);
    return;
  }
  glow.style.opacity = String(level * 0.9);
  glow.style.transform = motionQuery.matches ? '' : `scale(${(1 + level * 0.8).toFixed(2)})`;
  if (level > 0.5) group.dataset.hot = '1';
  else delete group.dataset.hot;
  if (entry.kind === 'hint') group.dataset.hint = '1';
  else delete group.dataset.hint;
}

export function paintEnergy(): void {
  const now = performance.now();
  energy.forEach((entry, key) => applyEnergy(key, entry, now));
}

function runEvent(event: Queued): void {
  if (event.type === 'on') {
    let entry = energy.get(event.key);
    if (!entry) {
      entry = { holds: 0, rel: 0, tail: 260, t0: 0, kind: 'solo' };
      energy.set(event.key, entry);
    }
    entry.holds += 1;
    entry.t0 = performance.now();
    entry.kind = event.kind;
  } else if (event.type === 'off') {
    const entry = energy.get(event.key);
    if (!entry) return;
    entry.holds = Math.max(0, entry.holds - 1);
    if (entry.holds === 0) {
      entry.rel = performance.now();
      entry.tail = event.ring ? 1500 : 260;
    }
  } else if (event.type === 'chord') {
    useAppStore.getState().setCur(event.ci);
    if (tabCols.length) tabCols.push(null);
  } else if (event.type === 'beat') {
    beatOn = event.n;
    paintBeats();
  } else if (event.type === 'count') {
    useAppStore.getState().setStatus(`Count-in: ${event.n}`);
    beatOn = event.n - 1;
    paintBeats();
  } else if (event.type === 'tab') {
    tabCols.push({ s: event.s, f: event.f });
    if (tabCols.length > 16) tabCols.shift();
    paintTab();
  } else {
    useAppStore.getState().setStatus(event.text);
  }
}

function frame(): void {
  raf = 0;
  const { now, latency } = audioClock();
  const due: Queued[] = [];
  for (let i = queue.length - 1; i >= 0; i--) {
    const event = queue[i];
    if (event && event.t + latency <= now) {
      due.push(event);
      queue.splice(i, 1);
    }
  }
  due.sort((a, b) => a.t - b.t).forEach(runEvent);
  paintEnergy();
  if (useAppStore.getState().playing || queue.length > 0 || energy.size > 0) wake();
}

function wake(): void {
  if (!raf) raf = requestAnimationFrame(frame);
}
