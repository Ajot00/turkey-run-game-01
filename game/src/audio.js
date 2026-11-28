// Every sound in the game is synthesised live with the Web Audio API:
// gobbles, clucks, knife whooshes, the oven's ding, the farmer's shout and
// the escape jingle. There is not a single audio file in the repository.
// The first user gesture creates the context (browsers block audio before
// one), and M toggles mute, remembered between visits.

import { MUTE_KEY } from './config.js';

function tone(context, { type, from, to, at, dur, gain, slideTo }) {
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + dur);
  if (slideTo !== undefined) osc.frequency.linearRampToValueAtTime(slideTo, at + dur);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(context.destination);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function noise(context, { at, dur, gain, low }) {
  const length = Math.max(1, Math.floor(context.sampleRate * dur));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = context.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(context.destination);
  source.start(at);
}

export function createAudio() {
  let context = null;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (muted) return null;
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function now() {
    const ctx = ensure();
    return ctx ? { ctx, t: ctx.currentTime + 0.02 } : null;
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        /* a private window forgets the choice; the game still plays */
      }
      return muted;
    },
    /** Called on the first gesture so later sounds are allowed. */
    unlock() {
      ensure();
    },
    /** The turkey's signature: two quick low gobbles. */
    gobble() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'sawtooth', from: 320, to: 140, at: s.t, dur: 0.09, gain: 0.16 });
      tone(s.ctx, { type: 'sawtooth', from: 280, to: 110, at: s.t + 0.11, dur: 0.12, gain: 0.16 });
    },
    cluck() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'square', from: 620, to: 420, at: s.t, dur: 0.06, gain: 0.08 });
    },
    jump() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'sine', from: 300, to: 640, at: s.t, dur: 0.14, gain: 0.1 });
    },
    slide() {
      const s = now();
      if (!s) return;
      noise(s.ctx, { at: s.t, dur: 0.22, gain: 0.12, low: 900 });
    },
    pickup() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'sine', from: 660, at: s.t, dur: 0.08, gain: 0.12 });
      tone(s.ctx, { type: 'sine', from: 990, at: s.t + 0.08, dur: 0.12, gain: 0.12 });
    },
    /** The carving knife dropping: a rising whistle, then a thud. */
    knife() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'sine', from: 1400, to: 500, at: s.t, dur: 0.25, gain: 0.07 });
      noise(s.ctx, { at: s.t + 0.24, dur: 0.12, gain: 0.16, low: 500 });
    },
    ovenDing() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'triangle', from: 1240, at: s.t, dur: 0.35, gain: 0.12 });
      tone(s.ctx, { type: 'triangle', from: 1240, at: s.t + 0.4, dur: 0.5, gain: 0.1 });
    },
    hurt() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'sawtooth', from: 220, to: 70, at: s.t, dur: 0.3, gain: 0.2 });
      noise(s.ctx, { at: s.t, dur: 0.18, gain: 0.14, low: 700 });
    },
    /** The farmer spots the turkey and shouts: a short angry bark. */
    shout() {
      const s = now();
      if (!s) return;
      tone(s.ctx, { type: 'square', from: 180, to: 90, at: s.t, dur: 0.16, gain: 0.14 });
      tone(s.ctx, { type: 'square', from: 160, to: 80, at: s.t + 0.18, dur: 0.2, gain: 0.14 });
    },
    caught() {
      const s = now();
      if (!s) return;
      [392, 370, 349, 311].forEach((freq, i) => {
        tone(s.ctx, { type: 'triangle', from: freq, at: s.t + i * 0.22, dur: 0.22, gain: 0.14 });
      });
    },
    /** Escaped: a rising little jig in C major. */
    escapeJingle() {
      const s = now();
      if (!s) return;
      [523, 659, 784, 1047, 784, 1047].forEach((freq, i) => {
        tone(s.ctx, { type: 'triangle', from: freq, at: s.t + i * 0.13, dur: 0.16, gain: 0.14 });
      });
    },
  };
}
