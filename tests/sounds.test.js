import test from 'node:test';
import assert from 'node:assert/strict';

function createMockAudioEnv() {
  const scheduledOscillators = [];
  const scheduledNoise = [];

  class FakeParam {
    constructor(initial = 0) {
      this.value = initial;
      this.events = [];
    }
    setValueAtTime(val, time) {
      this.events.push({ kind: 'set', val, time });
      this.value = val;
    }
    linearRampToValueAtTime(val, time) {
      this.events.push({ kind: 'linear', val, time });
      this.value = val;
    }
    exponentialRampToValueAtTime(val, time) {
      this.events.push({ kind: 'exp', val, time });
      this.value = val;
    }
  }

  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 44100;
      this.state = 'running';
      this.destination = {};
    }
    resume() {
      return Promise.resolve();
    }
    createDynamicsCompressor() {
      return {
        threshold: new FakeParam(),
        knee: new FakeParam(),
        ratio: new FakeParam(),
        attack: new FakeParam(),
        release: new FakeParam(),
        connect() {}
      };
    }
    createGain() {
      return { gain: new FakeParam(1), connect() {}, disconnect() {} };
    }
    createBiquadFilter() {
      return { type: 'lowpass', frequency: new FakeParam(), Q: new FakeParam(), connect() {}, disconnect() {} };
    }
    createBuffer(channels, frames) {
      const data = new Float32Array(frames);
      return { numberOfChannels: channels, length: frames, getChannelData: () => data };
    }
    createOscillator() {
      const gainMock = { gain: new FakeParam() };
      const node = {
        type: 'sine',
        frequency: new FakeParam(440),
        _gain: gainMock,
        connect(target) {
          if (target?.gain) this._gain = target;
        },
        disconnect() {},
        start() {},
        stop() {}
      };
      scheduledOscillators.push(node);
      return node;
    }
    createBufferSource() {
      const node = {
        buffer: null,
        connect() {},
        disconnect() {},
        start() {},
        stop() {}
      };
      scheduledNoise.push(node);
      return node;
    }
  }

  return { FakeAudioContext, scheduledOscillators, scheduledNoise };
}

test('sound engine schedules balanced, crisp, fun clicks with reduced low-pitch thuds and honors mute toggle', async () => {
  const prevWindow = globalThis.window;
  const { FakeAudioContext, scheduledOscillators, scheduledNoise } = createMockAudioEnv();

  globalThis.window = { AudioContext: FakeAudioContext };

  try {
    const sounds = await import('../src/sounds.js');
    sounds.setSoundEnabled(true);
    assert.equal(sounds.isSoundEnabled(), true);

    // Key taps should emphasize crisp melodic tones (>= 440 Hz) and avoid heavy < 120 Hz bass thuds.
    for (const key of ['0', '1', '5', '9', '.']) {
      scheduledOscillators.length = 0;
      sounds.playKeyTap(key);
      assert.ok(scheduledOscillators.length >= 2, `Expected multi-voice tap for key ${key}`);
      const peakMelodic = Math.max(
        ...scheduledOscillators.map((osc) => osc.frequency.events[0]?.val || 0)
      );
      assert.ok(peakMelodic >= 500, `Expected bright melodic tap voice for key ${key}, got ${peakMelodic}`);
      for (const osc of scheduledOscillators) {
        const minFreq = Math.min(...osc.frequency.events.map((e) => e.val));
        assert.ok(minFreq >= 120, `Key tap frequency dropped too deep (${minFreq} Hz)`);
      }
    }

    // Backspace delete should avoid heavy sub-bass boom while staying distinct.
    scheduledOscillators.length = 0;
    sounds.playKeyDelete();
    assert.ok(scheduledOscillators.length >= 2);
    for (const osc of scheduledOscillators) {
      const minFreq = Math.min(...osc.frequency.events.map((e) => e.val));
      assert.ok(minFreq >= 120, `Key delete dropped too deep (${minFreq} Hz)`);
    }

    // Quick chip, tab switch, surprise sparkle, success variants, delete, undo, error, modal, copy all schedule cleanly.
    scheduledOscillators.length = 0;
    scheduledNoise.length = 0;
    sounds.playQuickChip();
    sounds.playTabSwitch();
    sounds.playSurprise();
    sounds.playSuccess('expense');
    sounds.playSuccess('income');
    sounds.playSuccess('transfer');
    sounds.playSuccess('save');
    sounds.playDelete();
    sounds.playUndo();
    sounds.playError();
    sounds.playModalOpen();
    sounds.playCopy();
    assert.ok(scheduledOscillators.length > 15);
    assert.ok(scheduledNoise.length >= 5);

    // Verify balanced warm ground still exists on error/delete (140..340 Hz) for a non-tinny soundscape.
    scheduledOscillators.length = 0;
    sounds.playError();
    const errorStartFreqs = scheduledOscillators.map((osc) => osc.frequency.events[0]?.val || 0);
    assert.ok(
      errorStartFreqs.some((f) => f >= 170 && f <= 350),
      `Expected warm balanced mid-low error tone, got ${errorStartFreqs}`
    );

    // Muting stops scheduling new audio nodes.
    sounds.setSoundEnabled(false);
    assert.equal(sounds.isSoundEnabled(), false);
    scheduledOscillators.length = 0;
    scheduledNoise.length = 0;
    sounds.playKeyTap('4');
    sounds.playQuickChip();
    sounds.playSurprise();
    sounds.playSuccess('income');
    assert.equal(scheduledOscillators.length, 0);
    assert.equal(scheduledNoise.length, 0);
  } finally {
    globalThis.window = prevWindow;
  }
});
