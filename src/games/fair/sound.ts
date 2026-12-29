import { getEffectsVolume } from '../casino/fx';

// -----------------------------------------------
// THE FAIR'S SOUNDS (WebAudio, synthesized, no files)
// -----------------------------------------------
// The site's effects volume and mute apply (getEffectsVolume reads both). The scratch is a looping filtered
// noise whose loudness follows the finger's speed.

let context: AudioContext | null = null;
let output: GainNode | null = null;
let scratchGain: GainNode | null = null;
let scratchFilter: BiquadFilterNode | null = null;
let scratchSilence = 0;

/** Creates the audio context; call it from a touch (browsers refuse sound before one). */
export function wakeSound(): AudioContext | null {
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    output = context.createGain();
    output.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  if (output) output.gain.value = 0.6 * getEffectsVolume();
  return context;
}

/** A piece of stroke of `length` CSS pixels: the scratch noise swells, then fades if no stroke follows. */
export function scratchNoise(length: number): void {
  const ctx = wakeSound();
  if (!ctx || !output || getEffectsVolume() === 0) return;
  if (!scratchGain || !scratchFilter) startScratchLoop(ctx, output);
  if (!scratchGain || !scratchFilter) return;
  const now = ctx.currentTime;
  const loudness = Math.min(1, length / 22);
  scratchGain.gain.setTargetAtTime(0.05 + 0.22 * loudness, now, 0.02);
  scratchFilter.frequency.setTargetAtTime(1800 + 2600 * loudness, now, 0.03);
  window.clearTimeout(scratchSilence);
  scratchSilence = window.setTimeout(stopScratchNoise, 70);
}

export function stopScratchNoise(): void {
  window.clearTimeout(scratchSilence);
  if (context && scratchGain) scratchGain.gain.setTargetAtTime(0, context.currentTime, 0.04);
}

function startScratchLoop(ctx: AudioContext, destination: AudioNode): void {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  scratchFilter = ctx.createBiquadFilter();
  scratchFilter.type = 'bandpass';
  scratchFilter.Q.value = 0.9;
  scratchGain = ctx.createGain();
  scratchGain.gain.value = 0;
  source.connect(scratchFilter).connect(scratchGain).connect(destination);
  source.start();
}

function tone(freq: number, start: number, duration: number, type: OscillatorType, volume: number, slideTo?: number): void {
  const ctx = wakeSound();
  if (!ctx || !output || getEffectsVolume() === 0) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(output);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** A cell opens: a little pop, a step higher for each cell already open. */
export function playCellPop(openedCount: number): void {
  tone(520 + openedCount * 45, 0, 0.09, 'triangle', 0.14, 760 + openedCount * 45);
}

/** The last cell decides: two slow heartbeats. */
export function playHeartbeat(): void {
  tone(70, 0, 0.16, 'sine', 0.5, 50);
  tone(70, 0.22, 0.2, 'sine', 0.4, 48);
}

/** A win: a rising arpeggio, longer and brighter for a bigger prize (tier 0 to 2). */
export function playWin(tier: 0 | 1 | 2): void {
  const notes = [523, 659, 784, 1047, 1319, 1568];
  const count = tier === 0 ? 3 : tier === 1 ? 4 : 6;
  for (let i = 0; i < count; i++) tone(notes[i], i * 0.08, 0.22, 'triangle', 0.16);
  if (tier === 2) {
    for (const freq of [523, 659, 784]) tone(freq, count * 0.08, 0.9, 'triangle', 0.1);
  }
}

/** No trio: two soft falling notes. */
export function playNoWin(): void {
  tone(392, 0, 0.18, 'sine', 0.12);
  tone(311, 0.16, 0.3, 'sine', 0.1);
}

/** A ghost in the train: a wobbly falling whistle. */
export function playGhost(): void {
  tone(880, 0, 0.5, 'sine', 0.12, 220);
  tone(660, 0.08, 0.5, 'triangle', 0.06, 180);
}

/** The spark talent: a bright twinkle. */
export function playSpark(): void {
  for (let i = 0; i < 4; i++) tone(1568 + i * 220, i * 0.05, 0.12, 'triangle', 0.1);
}

/** The robot's stock collected: coins pouring. */
export function playCollect(): void {
  for (let i = 0; i < 6; i++) tone(1200 + (i % 3) * 180, i * 0.06, 0.07, 'square', 0.05);
}

/** Something bought. */
export function playBuy(): void {
  tone(660, 0, 0.07, 'triangle', 0.12);
  tone(990, 0.07, 0.12, 'triangle', 0.12);
}

/** A golden ticket won. */
export function playGolden(): void {
  for (const [i, freq] of [784, 988, 1175, 1568].entries()) tone(freq, i * 0.07, 0.25, 'sine', 0.12);
}
