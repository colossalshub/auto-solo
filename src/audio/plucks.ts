/** Karplus-Strong plucked string. One normalized buffer per MIDI note, retuned with playbackRate. */

interface PluckBuffer {
  buffer: AudioBuffer;
  rate: number;
}

const cache = new Map<number, PluckBuffer>();

function getPluck(context: AudioContext, midi: number): PluckBuffer {
  const cached = cache.get(midi);
  if (cached) return cached;

  const sampleRate = context.sampleRate;
  const frequency = 440 * Math.pow(2, (midi - 69) / 12);
  const period = Math.max(2, Math.round(sampleRate / frequency - 0.5));
  const actual = sampleRate / (period + 0.5);
  const length = Math.floor(sampleRate * 2.4);
  const buffer = context.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const ring = new Float32Array(period);
  let lowpass = 0;
  for (let i = 0; i < period; i++) {
    lowpass = lowpass * 0.35 + (Math.random() * 2 - 1) * 0.65;
    ring[i] = lowpass;
  }

  let cursor = 0;
  let peak = 0;
  const decay = 0.9965;
  for (let n = 0; n < length; n++) {
    const a = ring[cursor]!;
    const b = ring[(cursor + 1) % period]!;
    data[n] = a;
    ring[cursor] = (a + b) * 0.5 * decay;
    cursor = (cursor + 1) % period;
    if (n < period * 4 && Math.abs(a) > peak) peak = Math.abs(a);
  }
  const gain = peak > 0 ? 0.9 / peak : 1;
  for (let n = 0; n < length; n++) data[n] = data[n]! * gain;

  const pluck = { buffer, rate: frequency / actual };
  cache.set(midi, pluck);
  return pluck;
}

export function pluck(
  context: AudioContext,
  destination: AudioNode,
  midi: number,
  time: number,
  duration: number,
  velocity: number,
  release: number,
): void {
  const sample = getPluck(context, midi);
  const source = context.createBufferSource();
  source.buffer = sample.buffer;
  source.playbackRate.value = sample.rate;
  const amp = context.createGain();
  const peak = Math.max(0.0002, velocity);
  const hold = Math.max(0.01, duration);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(peak, time + 0.003);
  amp.gain.setValueAtTime(peak, time + hold);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + hold + release);
  source.connect(amp);
  amp.connect(destination);
  source.start(time);
  source.stop(time + hold + release + 0.05);
}

export function leadNote(
  context: AudioContext,
  destination: AudioNode,
  midi: number,
  time: number,
  duration: number,
  velocity: number,
  ring: boolean,
): void {
  pluck(context, destination, midi, time, duration, velocity, ring ? 1.4 : 0.12);
}
