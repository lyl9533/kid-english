let context: AudioContext | undefined;
let master: GainNode | undefined;
let enabled = true;

export function setSfxEnabled(value: boolean) {
  enabled = value;
  if (master) master.gain.value = value ? 0.5 : 0;
}

export function resumeAudio() {
  if (!enabled || typeof window === "undefined") return;
  try {
    if (!context) {
      const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      context = new Audio();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    }
    if (context.state !== "running") void context.resume().catch(() => {});
  } catch {
    // Some WebViews expose the API but disable playback.
    context = undefined;
  }
}

function envelope(ctx: AudioContext, at: number, duration: number, volume: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(master!);
  return gain;
}

function note(hz: number, length: number, delay = 0, end = hz, type: OscillatorType = "sine") {
  if (!enabled || !context || !master) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + length);
  osc.connect(envelope(context, start, length, 0.35));
  osc.start(start);
  osc.stop(start + length);
}

function noise(length: number, from: number, to: number) {
  if (!enabled || !context || !master) return;
  const start = context.currentTime;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  source.connect(filter).connect(envelope(context, start, length, 0.4));
  source.start(start);
}

function melody(notes: number[], step: number, type: OscillatorType = "sine") {
  notes.forEach((hz, i) => note(hz, step * 3, i * step, hz, type));
}

export const sfx = {
  tap: () => note(620, 0.085, 0, 420),
  correct: () => melody([523.25, 659.25, 784], 0.1),
  wrong: () => note(280, 0.34, 0, 165),
  hit() {
    noise(0.16, 5000, 400);
    note(145, 0.21, 0, 58);
  },
  combo(k: number) {
    const pitch = 440 * 2 ** (Math.min(k, 16) / 12);
    melody([pitch, pitch * 1.5], 0.09);
  },
  coin: () => melody([988, 1319], 0.105),
  chest() {
    note(250, 0.46, 0, 1175, "triangle");
    [1319, 1568, 2093].forEach((hz, i) => note(hz, 0.35, 0.35 + i * 0.065));
  },
  pop: () => note(310, 0.13, 0, 1100),
  levelUp: () => melody([392, 523, 659, 784, 1047], 0.14, "triangle"),
  win: () => melody([523, 659, 784, 1047, 784, 988, 1047], 0.15, "triangle"),
  whoosh: () => noise(0.42, 700, 8500),
};
