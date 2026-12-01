/** Web Audio graph. A new graph per play session lets Stop mute notes that are already scheduled. */

export interface AudioGraph {
  out: GainNode;
  lead: GainNode;
  chord: GainNode;
  bass: GainNode;
  leadMix: GainNode;
  drum: GainNode;
  click: GainNode;
}

/** Full level matches the mix the parts were written at. The lead control sits after the shaper, so it changes loudness and leaves the tone alone. */
const FULL = { lead: 0.9, chord: 0.5, bass: 1.1, drum: 0.7, click: 0.7 };

export interface MixLevels {
  lead: number;
  chords: number;
  bass: number;
  drums: number;
  click: number;
}

let ctx: AudioContext | null = null;
let freeGraph: AudioGraph | null = null;
let session: AudioGraph | null = null;
let noise: AudioBuffer | null = null;

export function audioContext(): AudioContext | null {
  return ctx;
}

export function audioClock(): { now: number; latency: number } {
  if (!ctx) return { now: 0, latency: 0 };
  return { now: ctx.currentTime, latency: ctx.outputLatency || 0 };
}

export function ensureAudio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    freeGraph = makeGraph(ctx);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function noiseBuffer(): AudioBuffer {
  if (!noise) throw new Error('Audio is not ready');
  return noise;
}

/** Graph used for a clicked fret: the live session while playing, otherwise the idle graph. */
export function leadGraph(): AudioGraph {
  const graph = session ?? freeGraph;
  if (!graph) throw new Error('Audio is not ready');
  return graph;
}

export function currentSession(): AudioGraph | null {
  return session;
}

export function beginSession(): AudioGraph {
  session = makeGraph(ensureAudio());
  return session;
}

export function applyMix(levels: MixLevels): void {
  const now = ctx?.currentTime ?? 0;
  for (const graph of [session, freeGraph]) {
    if (!graph) continue;
    setBus(graph.leadMix, FULL.lead * (levels.lead / 100), now);
    setBus(graph.chord, FULL.chord * (levels.chords / 100), now);
    setBus(graph.bass, FULL.bass * (levels.bass / 100), now);
    setBus(graph.drum, FULL.drum * (levels.drums / 100), now);
    setBus(graph.click, FULL.click * (levels.click / 100), now);
  }
}

function setBus(node: GainNode, value: number, now: number): void {
  node.gain.cancelScheduledValues(now);
  node.gain.setTargetAtTime(Math.max(0, value), now, 0.02);
}

export function endSession(): void {
  if (!session || !ctx) return;
  const old = session;
  session = null;
  const now = ctx.currentTime;
  old.out.gain.cancelScheduledValues(now);
  old.out.gain.setTargetAtTime(0, now, 0.02);
  window.setTimeout(() => {
    try {
      old.out.disconnect();
    } catch {
      /* already disconnected */
    }
  }, 400);
}

function makeGraph(context: AudioContext): AudioGraph {
  const out = context.createGain();
  out.connect(context.destination);

  const comp = context.createDynamicsCompressor();
  const master = context.createGain();
  master.gain.value = 0.8;
  master.connect(comp);
  comp.connect(out);

  const lead = context.createGain();
  const shaper = context.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 512 - 1;
    curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2);
  }
  shaper.curve = curve;
  const lowpass = context.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 3800;
  const leadBus = context.createGain();
  leadBus.gain.value = 0.9;
  lead.connect(shaper);
  shaper.connect(lowpass);
  lowpass.connect(leadBus);
  leadBus.connect(master);

  const delay = context.createDelay(1);
  delay.delayTime.value = 0.27;
  const feedback = context.createGain();
  feedback.gain.value = 0.28;
  const wet = context.createGain();
  wet.gain.value = 0.2;
  leadBus.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(master);

  const chord = context.createGain();
  chord.gain.value = 0.5;
  const chordFilter = context.createBiquadFilter();
  chordFilter.type = 'lowpass';
  chordFilter.frequency.value = 3000;
  chord.connect(chordFilter);
  chordFilter.connect(master);

  const bass = context.createGain();
  bass.gain.value = 1.1;
  const bassFilter = context.createBiquadFilter();
  bassFilter.type = 'lowpass';
  bassFilter.frequency.value = 520;
  bass.connect(bassFilter);
  bassFilter.connect(master);

  const drum = context.createGain();
  drum.gain.value = FULL.drum;
  drum.connect(master);

  const click = context.createGain();
  click.gain.value = FULL.click;
  click.connect(master);

  return { out, lead, leadMix: leadBus, chord, bass, drum, click };
}
