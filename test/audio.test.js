import assert from "node:assert/strict";
import test from "node:test";
import { soundNames, renderEffectSamples, createArenaAudio } from "../src/audio.js";
import { classes, enemyAttacks } from "../src/tower.ts";

test("every sound cue referenced by tower data and combat exists in audio.js", () => {
  const required = new Set([
    "wave", "hurt", "shadeFall", "dodge", "rush", "bell", "impact", "riseImpact", "boltImpact", "bolt", "dashBolt",
    "orbFinisher", "forceWall", "starfall", "starImpact", "blink", "shockwave", "beam", "wardBlock"
  ]);
  for (const spec of Object.values(enemyAttacks)) {
    if (spec.sound) required.add(spec.sound);
    if (spec.tell) required.add(spec.tell);
  }
  for (const spec of Object.values(classes)) {
    for (const attack of [...spec.attacks, spec.dashAttack]) {
      if (attack.sound) required.add(attack.sound);
      if (attack.impact) required.add(attack.impact);
    }
  }
  for (const name of required) {
    assert(soundNames.includes(name), `missing audio cue "${name}"`);
  }
});

test("every audio cue renders finite, non-silent, non-clipping PCM samples across variants", () => {
  for (const name of soundNames) {
    const variants = [0, 1, 2].map(v => renderEffectSamples(name, 22050, v));
    for (const [index, samples] of variants.entries()) {
      assert(samples instanceof Float32Array && samples.length > 0, `${name} variant ${index} empty`);
      let peak = 0;
      let energy = 0;
      for (let i = 0; i < samples.length; i++) {
        const value = samples[i];
        assert(Number.isFinite(value), `${name} variant ${index} non-finite sample at ${i}`);
        peak = Math.max(peak, Math.abs(value));
        energy += value * value;
      }
      assert(peak <= 1.0, `${name} variant ${index} clipped at ${peak}`);
      assert(energy > 0.01, `${name} variant ${index} too quiet (${energy})`);
    }
  }
  // Combat impacts vary across variants so repeated hits sound organic rather than identical.
  const a = renderEffectSamples("impact", 22050, 0);
  const b = renderEffectSamples("impact", 22050, 1);
  let diff = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) diff += Math.abs(a[i] - b[i]);
  assert(diff > 1, "expected distinct variant waveforms for combat impact");

  // Melodic non-varying cue (wave) renders on exact concert pitch (392 Hz first note, not flat).
  const wave0 = renderEffectSamples("wave", 44100, 0);
  const wave1 = renderEffectSamples("wave", 44100, 1);
  assert.deepEqual(wave0, wave1, "variation: 0 cue stays identical across variants");
  let first = -1;
  let last = -1;
  let cycles = -1;
  for (let i = 400; i < 3000; i++) {
    if (wave0[i - 1] <= 0 && wave0[i] > 0) {
      if (first < 0) first = i;
      last = i;
      cycles++;
    }
  }
  const freq = cycles / ((last - first) / 44100);
  assert(Math.abs(freq - 392) < 1.5, `expected wave first note near 392 Hz, measured ${freq.toFixed(2)} Hz`);
  assert.equal(renderEffectSamples("nonexistent"), null);
});

test("createArenaAudio applies per-hit playback variation and respects mute storage", async () => {
  const played = [];
  class FakeAudioContext {
    constructor() {
      this.sampleRate = 22050;
      this.state = "suspended";
      this.currentTime = 0;
      this.destination = {};
    }
    async resume() { this.state = "running"; }
    createGain() {
      return {
        gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} },
        connect(target) { return target; }
      };
    }
    createDynamicsCompressor() {
      return { threshold: {}, ratio: {}, attack: {}, release: {}, connect(target) { return target; } };
    }
    createBuffer(channels, length) {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    }
    createBufferSource() {
      const source = {
        buffer: null,
        playbackRate: { value: 1 },
        connect() {},
        disconnect() {},
        stop() {},
        start() { played.push({ rate: source.playbackRate.value, buffer: source.buffer }); }
      };
      return source;
    }
  }

  const store = new Map();
  let roll = 0;
  const rolls = [0.1, 0.9, 0.5];
  const audio = createArenaAudio({
    AudioContextImpl: FakeAudioContext,
    storage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    random: () => rolls[roll++ % rolls.length]
  });

  assert.equal(audio.enabled, true);
  assert.equal(audio.ready, false);
  audio.play("impact");
  assert.equal(played.length, 0);

  await audio.unlock();
  assert.equal(audio.ready, true);
  audio.play("impact");
  audio.play("impact");
  assert.equal(played.length, 2);
  assert.notEqual(played[0].rate, played[1].rate);
  assert.notEqual(played[0].buffer, played[1].buffer);

  // Melodic cue stays on pitch.
  audio.play("wave");
  assert.equal(played[2].rate, 1);

  await audio.toggle();
  assert.equal(audio.enabled, false);
  assert.equal(store.get("moss-and-mace-sound"), "muted");
  audio.play("impact");
  assert.equal(played.length, 3);
});
