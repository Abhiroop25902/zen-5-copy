export const arenaAudio = (() => {
  "use strict";

  // Each original effect is a short mix of swept tones and band-limited noise.
  // Keeping the recipes local makes the game usable from a file with no media fetches.
  const effects = {
    sweep: {
      noise: [[0, 0.102, 0.026, 0.29, 1450, 3250]],
      tones: [[0.015, 0.080, 0.013, 0.045, 680, 455]]
    },
    reverse: {
      noise: [[0, 0.086, 0.020, 0.32, 1740, 3600]],
      tones: [[0.009, 0.065, 0.008, 0.046, 880, 585]]
    },
    drive: {
      noise: [[0, 0.098, 0.022, 0.36, 1280, 2900]],
      tones: [[0.013, 0.067, 0.009, 0.060, 730, 410]]
    },
    rise: {
      noise: [[0, 0.108, 0.023, 0.35, 1240, 4040]],
      tones: [[0.013, 0.097, 0.018, 0.075, 390, 1200]]
    },
    riseImpact: {
      noise: [[0, 0.086, 0.004, 0.43, 1700, 3600]],
      tones: [[0, 0.092, 0.004, 0.16, 505, 205], [0.005, 0.108, 0.004, 0.09, 2580, 2380]]
    },
    downstroke: {
      noise: [[0, 0.134, 0.026, 0.40, 2800, 1680]],
      tones: [[0.012, 0.103, 0.020, 0.080, 760, 310]]
    },
    impact: {
      noise: [[0, 0.073, 0.004, 0.45, 1350, 3200]],
      tones: [[0, 0.068, 0.005, 0.17, 445, 146], [0.005, 0.086, 0.004, 0.087, 2340, 2120]]
    },
    slam: {
      noise: [[0, 0.135, 0.004, 0.48, 1200, 3150], [0.018, 0.13, 0.008, 0.20, 520, 910]],
      tones: [[0, 0.15, 0.005, 0.24, 310, 88], [0.004, 0.15, 0.005, 0.12, 1850, 1650],
        [0.006, 0.16, 0.004, 0.065, 2850, 2710]]
    },
    hurt: {
      noise: [[0, 0.104, 0.003, 0.33, 980, 2100]],
      tones: [[0, 0.093, 0.004, 0.22, 370, 119], [0.010, 0.12, 0.005, 0.075, 1720, 1430]]
    },
    shadeTell: {
      noise: [[0, 0.074, 0.012, 0.15, 780, 1280]],
      tones: [[0, 0.09, 0.008, 0.072, 310, 435]]
    },
    lungeTell: {
      noise: [[0, 0.157, 0.027, 0.21, 540, 1350]],
      tones: [[0.012, 0.15, 0.02, 0.066, 170, 380], [0.054, 0.08, 0.012, 0.044, 560, 750]]
    },
    bite: {
      noise: [[0, 0.079, 0.003, 0.33, 1740, 925]],
      tones: [[0, 0.056, 0.003, 0.12, 510, 220]]
    },
    lunge: {
      noise: [[0, 0.142, 0.012, 0.35, 1100, 2140]],
      tones: [[0, 0.122, 0.011, 0.11, 420, 142]]
    },
    shadeFall: {
      noise: [[0.036, 0.158, 0.012, 0.19, 1050, 610]],
      tones: [[0.024, 0.152, 0.009, 0.10, 555, 155]]
    },
    wave: {
      noise: [],
      tones: [[0, 0.134, 0.010, 0.062, 392, 392], [0.077, 0.150, 0.012, 0.074, 523, 523]]
    },
    rush: {
      noise: [[0, 0.23, 0.024, 0.31, 420, 1850]],
      tones: [[0.05, 0.18, 0.016, 0.12, 255, 82]]
    },
    dodge: {
      noise: [[0, 0.115, 0.014, 0.28, 1650, 3900], [0, 0.055, 0.004, 0.16, 480, 920]],
      tones: [[0, 0.075, 0.008, 0.055, 520, 260]]
    },
    bell: {
      noise: [[0, 0.14, 0.006, 0.18, 220, 600]],
      tones: [[0, 0.24, 0.006, 0.17, 130, 66], [0.012, 0.33, 0.008, 0.06, 660, 650],
        [0.021, 0.25, 0.008, 0.036, 976, 968]]
    },
    spit: {
      noise: [[0, 0.11, 0.012, 0.19, 960, 1280]],
      tones: [[0.009, 0.16, 0.015, 0.053, 720, 320]]
    },
    hex: {
      noise: [[0.031, 0.13, 0.010, 0.28, 450, 1800]],
      tones: [[0, 0.21, 0.018, 0.105, 1000, 133], [0.035, 0.20, 0.012, 0.075, 174, 78]]
    }
  };

  const preferenceKey = "moss-and-mace-sound";
  let context;
  let output;
  let enabled = true;
  let pending;
  const buffers = new Map();
  const voices = new Set();
  try {
    enabled = localStorage.getItem(preferenceKey) !== "muted";
  } catch {
    // Keep the default when the browser blocks storage.
  }

  function mixLayer(samples, sampleRate, layer, isNoise) {
    const [start, length, attack, level, pitchStart, pitchEnd] = layer;
    const firstSample = Math.round(start * sampleRate);
    const frames = Math.round(length * sampleRate);
    const tau = 2 * Math.PI;
    let phase = 0;
    let low = 0;
    let high = 0;
    let random = 0x4fc3192a ^ Math.round(pitchStart * 65536);
    for (let frame = 0; frame < frames && firstSample + frame < samples.length; frame++) {
      const age = frame / sampleRate;
      const fraction = age / length;
      const pitch = pitchStart + (pitchEnd - pitchStart) * fraction;
      const envelope = age < attack ? age / attack : ((length - age) / (length - attack)) ** 2.6;
      let signal;
      if (isNoise) {
        random = (Math.imul(1664525, random) + 1013904223) >>> 0;
        const noise = random / 0x80000000 - 1;
        low += (noise - low) * (1 - Math.exp(-tau * pitch * 0.56 / sampleRate));
        high += (noise - high) * (1 - Math.exp(-tau * pitch * 1.70 / sampleRate));
        signal = high - low;
      } else {
        phase += tau * pitch / sampleRate;
        signal = Math.sin(phase);
      }
      samples[firstSample + frame] += signal * envelope * level;
    }
  }

  function getBuffer(kind) {
    if (buffers.has(kind)) return buffers.get(kind);
    const effect = effects[kind];
    const duration = Math.max(...[...effect.noise, ...effect.tones].map(([start, length]) => start + length));
    const sampleRate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
    const samples = buffer.getChannelData(0);
    for (const layer of effect.noise) mixLayer(samples, sampleRate, layer, true);
    for (const layer of effect.tones) mixLayer(samples, sampleRate, layer, false);
    buffers.set(kind, buffer);
    return buffer;
  }

  async function resume() {
    context ??= new AudioContext();
    if (!output) {
      output = context.createGain();
      output.gain.value = 0;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      output.connect(limiter).connect(context.destination);
    }
    if (context.state !== "running") await context.resume();
    updateVolume();
  }

  function updateVolume() {
    if (!output) return;
    const now = context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(enabled ? 0.68 : 0, now, 0.006);
    if (!enabled) for (const voice of voices) voice.stop(now + 0.025);
  }

  function unlock() {
    if (!enabled || context?.state === "running") return Promise.resolve();
    pending ??= resume().catch(() => {}).finally(() => { pending = undefined; });
    return pending;
  }

  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem(preferenceKey, enabled ? "on" : "muted");
    } catch {
      // The setting still applies for this session.
    }
    updateVolume();
    return unlock();
  }

  function play(kind) {
    if (!enabled || context?.state !== "running" || !Object.hasOwn(effects, kind)) return;
    const voice = context.createBufferSource();
    voice.buffer = getBuffer(kind);
    voice.connect(output);
    voices.add(voice);
    voice.onended = () => {
      voices.delete(voice);
      voice.disconnect();
    };
    voice.start();
  }

  return {
    play, toggle, unlock,
    get enabled() { return enabled; },
    get ready() { return context?.state === "running"; }
  };
})();
