import { SOUND_KEY } from './constants';

const HAPTIC_PATTERNS = {
  tick: 7,
  light: 8,
  soft: 11,
  success: [10, 35, 14],
  error: [14, 45, 14]
};

const DIGIT_FREQUENCIES = {
  '1': 523.25,
  '2': 587.33,
  '3': 659.25,
  '4': 783.99,
  '5': 880.0,
  '6': 1046.5,
  '7': 587.33,
  '8': 659.25,
  '9': 783.99,
  '0': 440.0,
  '.': 987.77
};

let audioContext = null;
let masterBus = null;
let cachedNoiseBuffer = null;
let iosSwitchElement = null;
let soundEnabled = readInitialSoundPreference();

function readInitialSoundPreference() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

function pulseIosSwitchElement() {
  if (typeof document === 'undefined') return;
  try {
    if (!iosSwitchElement) {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      Object.assign(label.style, {
        position: 'fixed',
        left: '-9999px',
        top: '-9999px',
        opacity: '0',
        pointerEvents: 'none'
      });

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('switch', '');
      checkbox.tabIndex = -1;

      label.appendChild(checkbox);
      document.body.appendChild(label);
      iosSwitchElement = label;
    }
    iosSwitchElement.click();
  } catch {
    // Ignore on browsers without HTML switch haptic support.
  }
}

export function triggerHaptic(pattern = 'light') {
  if (typeof window === 'undefined') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(HAPTIC_PATTERNS[pattern] || 8);
      return;
    }
    if (!('ontouchstart' in window || navigator.maxTouchPoints > 0)) return;
    pulseIosSwitchElement();
    if (pattern === 'success' || pattern === 'error') {
      setTimeout(pulseIosSwitchElement, 55);
    }
  } catch {
    // Suppress hardware vibration errors on restricted devices.
  }
}

function getAudioEngine() {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      audioContext = new AudioCtor();

      // Master dynamics compressor prevents output clipping across mobile speakers.
      const compressor = audioContext.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, audioContext.currentTime);
      compressor.knee.setValueAtTime(18, audioContext.currentTime);
      compressor.ratio.setValueAtTime(4, audioContext.currentTime);
      compressor.attack.setValueAtTime(0.003, audioContext.currentTime);
      compressor.release.setValueAtTime(0.12, audioContext.currentTime);

      const masterGain = audioContext.createGain();
      masterGain.gain.setValueAtTime(0.855, audioContext.currentTime);
      compressor.connect(masterGain);
      masterGain.connect(audioContext.destination);
      masterBus = compressor;

      const sampleRate = audioContext.sampleRate;
      const frameCount = Math.floor(sampleRate * 0.25);
      cachedNoiseBuffer = audioContext.createBuffer(1, frameCount, sampleRate);
      const samples = cachedNoiseBuffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) samples[i] = Math.random() * 2 - 1;
    }

    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return { ctx: audioContext, out: masterBus, noise: cachedNoiseBuffer };
  } catch {
    return null;
  }
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  try {
    localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off');
  } catch {
    // Ignore restricted storage write environments.
  }
}

export function unlockAudio() {
  getAudioEngine();
}

function humanizeFrequency(freq, tolerance = 0.012) {
  return freq * (1 + (Math.random() * 2 - 1) * tolerance);
}

function scheduleTone(
  engine,
  { freqStart, freqEnd = freqStart, duration = 0.08, delay = 0, volume = 0.12, type = 'sine', attack = 0.004, lowpassFreq = null }
) {
  const { ctx, out } = engine;
  const start = ctx.currentTime + delay;
  const end = start + duration;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), start);
  if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), end);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  if (lowpassFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpassFreq, start);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(out);
  osc.start(start);
  osc.stop(end + 0.02);
}

function scheduleNoiseTransient(
  engine,
  { duration = 0.012, delay = 0, volume = 0.08, filterType = 'bandpass', freqStart = 2000, freqEnd = freqStart, q = 1.6 }
) {
  const { ctx, out, noise } = engine;
  if (!noise) return;

  const start = ctx.currentTime + delay;
  const end = start + duration;
  const source = ctx.createBufferSource();
  source.buffer = noise;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, start);
  filter.frequency.setValueAtTime(Math.max(40, freqStart), start);
  if (freqEnd !== freqStart) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), end);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.002, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  source.start(start);
  source.stop(end + 0.015);
}

function withAudio(hapticStyle, synthesize) {
  if (hapticStyle) triggerHaptic(hapticStyle);
  if (!soundEnabled) return;
  const engine = getAudioEngine();
  if (!engine) return;
  try {
    synthesize(engine);
  } catch {
    // Ignore transient Web Audio synthesis errors.
  }
}

export function playKeyTap(digit = '0') {
  withAudio(null, (engine) => {
    const pitch = humanizeFrequency(DIGIT_FREQUENCIES[String(digit)] || 523.25);
    scheduleNoiseTransient(engine, { duration: 0.006, volume: 0.09, freqStart: humanizeFrequency(2600, 0.06), q: 1.8 });
    scheduleTone(engine, { freqStart: humanizeFrequency(195, 0.04), freqEnd: 78, duration: 0.036, volume: 0.22, attack: 0.002 });
    scheduleTone(engine, { freqStart: pitch, freqEnd: pitch * 0.985, duration: 0.055, volume: 0.055, type: 'triangle', attack: 0.002, lowpassFreq: 2200 });
  });
}

export function playKeyDelete() {
  withAudio(null, (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.009, volume: 0.08, freqStart: 1200, freqEnd: 700, q: 1.4 });
    scheduleTone(engine, { freqStart: 180, freqEnd: 65, duration: 0.055, volume: 0.24, attack: 0.002 });
  });
}

export function playQuickChip() {
  withAudio(null, (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.004, volume: 0.055, filterType: 'highpass', freqStart: 3000, q: 1.0 });
    scheduleTone(engine, { freqStart: humanizeFrequency(390, 0.03), freqEnd: humanizeFrequency(820, 0.03), duration: 0.046, volume: 0.14, attack: 0.003 });
  });
}

export function playTabSwitch() {
  withAudio('tick', (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.004, volume: 0.085, freqStart: 2200, q: 2.2 });
    scheduleTone(engine, { freqStart: 270, freqEnd: 460, duration: 0.038, volume: 0.14, type: 'triangle', attack: 0.002, lowpassFreq: 1600 });
  });
}

export function playSuccess(kind = 'expense') {
  withAudio('success', (engine) => {
    if (kind === 'income') {
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, idx) => {
        const delay = idx * 0.042;
        scheduleTone(engine, { freqStart: freq, duration: 0.24 + idx * 0.03, delay, volume: 0.11, type: 'triangle', lowpassFreq: 3800 });
        scheduleTone(engine, { freqStart: freq * 2, duration: 0.14, delay, volume: 0.035, attack: 0.003 });
      });
      scheduleTone(engine, { freqStart: 130.81, duration: 0.22, volume: 0.14, attack: 0.01 });
      return;
    }

    if (kind === 'transfer') {
      scheduleNoiseTransient(engine, { duration: 0.11, volume: 0.075, freqStart: 450, freqEnd: 1900, q: 1.5 });
      scheduleTone(engine, { freqStart: 392, freqEnd: 587.33, duration: 0.09, delay: 0.02, volume: 0.13, attack: 0.005 });
      scheduleTone(engine, { freqStart: 783.99, duration: 0.18, delay: 0.085, volume: 0.12, type: 'triangle', attack: 0.003, lowpassFreq: 3200 });
      scheduleTone(engine, { freqStart: 1567.98, duration: 0.12, delay: 0.085, volume: 0.035 });
      return;
    }

    if (kind === 'save') {
      scheduleTone(engine, { freqStart: 739.99, duration: 0.13, volume: 0.11, attack: 0.003 });
      scheduleTone(engine, { freqStart: 987.77, duration: 0.22, delay: 0.06, volume: 0.13, attack: 0.003 });
      scheduleTone(engine, { freqStart: 1975.53, duration: 0.15, delay: 0.06, volume: 0.035, attack: 0.002 });
      return;
    }

    scheduleNoiseTransient(engine, { duration: 0.006, volume: 0.08, freqStart: 2800, q: 2.0 });
    scheduleTone(engine, { freqStart: 220, freqEnd: 95, duration: 0.04, volume: 0.16, attack: 0.002 });
    scheduleTone(engine, { freqStart: 987.77, duration: 0.11, delay: 0.015, volume: 0.11, type: 'triangle', attack: 0.002, lowpassFreq: 4200 });
    scheduleTone(engine, { freqStart: 1318.51, duration: 0.24, delay: 0.07, volume: 0.12, attack: 0.002 });
    scheduleTone(engine, { freqStart: 2637.02, duration: 0.18, delay: 0.072, volume: 0.04, attack: 0.002 });
  });
}

export function playDelete() {
  withAudio('soft', (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.025, volume: 0.07, freqStart: 1500, freqEnd: 500, q: 1.2 });
    scheduleTone(engine, { freqStart: 380, freqEnd: 115, duration: 0.095, volume: 0.16, type: 'triangle', attack: 0.003, lowpassFreq: 1400 });
  });
}

export function playUndo() {
  withAudio('light', (engine) => {
    scheduleTone(engine, { freqStart: 220, freqEnd: 520, duration: 0.065, volume: 0.13, attack: 0.003 });
    scheduleTone(engine, { freqStart: 520, freqEnd: 780, duration: 0.095, delay: 0.055, volume: 0.12, type: 'triangle', attack: 0.003, lowpassFreq: 2600 });
  });
}

export function playError() {
  withAudio('error', (engine) => {
    scheduleTone(engine, { freqStart: 210, freqEnd: 135, duration: 0.065, volume: 0.16, type: 'triangle', attack: 0.002, lowpassFreq: 900 });
    scheduleTone(engine, { freqStart: 165, freqEnd: 105, duration: 0.085, delay: 0.08, volume: 0.17, type: 'triangle', attack: 0.002, lowpassFreq: 800 });
  });
}

export function playModalOpen() {
  withAudio(null, (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.04, volume: 0.04, freqStart: 600, freqEnd: 1500, q: 1.0 });
    scheduleTone(engine, { freqStart: 240, freqEnd: 410, duration: 0.06, volume: 0.08, attack: 0.005 });
  });
}

export function playCopy() {
  withAudio('tick', (engine) => {
    scheduleNoiseTransient(engine, { duration: 0.004, volume: 0.07, filterType: 'highpass', freqStart: 2600 });
    scheduleTone(engine, { freqStart: 980, duration: 0.035, volume: 0.09, attack: 0.002 });
    scheduleTone(engine, { freqStart: 1480, duration: 0.06, delay: 0.04, volume: 0.1, attack: 0.002 });
  });
}
