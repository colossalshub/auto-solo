/** Kick, snare, hat, and click. Noise hits share the engine's noise buffer. */

function noiseHit(
  context: AudioContext,
  noise: AudioBuffer,
  destination: AudioNode,
  time: number,
  duration: number,
  type: BiquadFilterType,
  frequency: number,
  velocity: number,
): void {
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const amp = context.createGain();
  amp.gain.setValueAtTime(velocity, time);
  amp.gain.exponentialRampToValueAtTime(0.001, time + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(destination);
  source.start(time);
  source.stop(time + duration + 0.02);
}

export function kick(context: AudioContext, destination: AudioNode, time: number, velocity: number): void {
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
  amp.gain.setValueAtTime(velocity, time);
  amp.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
  osc.connect(amp);
  amp.connect(destination);
  osc.start(time);
  osc.stop(time + 0.3);
}

export function snare(
  context: AudioContext,
  noise: AudioBuffer,
  destination: AudioNode,
  time: number,
  velocity: number,
): void {
  noiseHit(context, noise, destination, time, 0.16, 'bandpass', 1900, velocity);
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 190;
  amp.gain.setValueAtTime(velocity * 0.5, time);
  amp.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  osc.connect(amp);
  amp.connect(destination);
  osc.start(time);
  osc.stop(time + 0.12);
}

export function hat(
  context: AudioContext,
  noise: AudioBuffer,
  destination: AudioNode,
  time: number,
  velocity: number,
): void {
  noiseHit(context, noise, destination, time, 0.045, 'highpass', 7500, velocity);
}

export function click(context: AudioContext, destination: AudioNode, time: number, accent: boolean): void {
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.frequency.value = accent ? 1500 : 1000;
  amp.gain.setValueAtTime(0.35, time);
  amp.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  osc.connect(amp);
  amp.connect(destination);
  osc.start(time);
  osc.stop(time + 0.06);
}
