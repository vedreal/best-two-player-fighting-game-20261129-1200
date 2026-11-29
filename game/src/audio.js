// Synthesized sound effects with the Web Audio API. No audio files are
// shipped: every sound is a short oscillator or noise burst built here.
// Audio starts only after the player presses a key or clicks, which is
// what browsers require.

export function makeAudio() {
  return { ctx: null, muted: false };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.ctx = new Ctor();
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

function tone(audio, freq, duration, type, gainValue, slideTo) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noise(audio, duration, gainValue, lowpass) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sfx = {
  jab(audio) { tone(audio, 220, 0.07, 'square', 0.12, 140); noise(audio, 0.05, 0.15, 3000); },
  heavy(audio) { tone(audio, 140, 0.14, 'square', 0.2, 70); noise(audio, 0.12, 0.25, 1200); },
  special(audio) { tone(audio, 520, 0.25, 'sawtooth', 0.14, 1300); noise(audio, 0.2, 0.18, 5000); },
  block(audio) { tone(audio, 900, 0.06, 'triangle', 0.12, 700); },
  jump(audio) { tone(audio, 300, 0.12, 'sine', 0.08, 620); },
  ko(audio) {
    tone(audio, 90, 0.5, 'sawtooth', 0.25, 40);
    noise(audio, 0.4, 0.3, 800);
    tone(audio, 440, 0.3, 'triangle', 0.1, 880);
  },
  round(audio) { tone(audio, 660, 0.12, 'triangle', 0.14); tone(audio, 880, 0.2, 'triangle', 0.14); },
  win(audio) {
    for (const [i, freq] of [523, 659, 784, 1047].entries()) {
      setTimeout(() => tone(audio, freq, 0.22, 'triangle', 0.14), i * 130);
    }
  },
};
