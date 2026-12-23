const EFFECTS = {
  // Paladin swings — layered breathy air whoosh + warm wooden/steel resonance
  sweep: {
    variation: 0.055,
    noise: [
      { start: 0, length: 0.115, attack: 0.024, level: 0.28, pitchStart: 1200, pitchEnd: 3100, curve: 0.7, q: 1.4 },
      { start: 0.012, length: 0.082, attack: 0.014, level: 0.14, pitchStart: 520, pitchEnd: 1050, curve: 0.8, q: 1.1 }
    ],
    tones: [
      { start: 0.014, length: 0.088, attack: 0.012, level: 0.055, pitchStart: 640, pitchEnd: 390, curve: 0.75, timbre: "warm" },
      { start: 0.008, length: 0.064, attack: 0.010, level: 0.032, pitchStart: 290, pitchEnd: 185, curve: 0.8, timbre: "thump" }
    ]
  },
  reverse: {
    variation: 0.055,
    noise: [
      { start: 0, length: 0.098, attack: 0.018, level: 0.30, pitchStart: 1550, pitchEnd: 3550, curve: 0.65, q: 1.5 },
      { start: 0.008, length: 0.072, attack: 0.012, level: 0.13, pitchStart: 640, pitchEnd: 1320, curve: 0.8, q: 1.1 }
    ],
    tones: [
      { start: 0.010, length: 0.074, attack: 0.009, level: 0.052, pitchStart: 820, pitchEnd: 510, curve: 0.7, timbre: "warm" },
      { start: 0.006, length: 0.058, attack: 0.008, level: 0.028, pitchStart: 350, pitchEnd: 220, curve: 0.8, timbre: "thump" }
    ]
  },
  drive: {
    variation: 0.05,
    noise: [
      { start: 0, length: 0.112, attack: 0.020, level: 0.34, pitchStart: 980, pitchEnd: 2850, curve: 0.68, q: 1.35 },
      { start: 0.014, length: 0.092, attack: 0.016, level: 0.18, pitchStart: 360, pitchEnd: 820, curve: 0.8, q: 1.0 }
    ],
    tones: [
      { start: 0.012, length: 0.082, attack: 0.010, level: 0.070, pitchStart: 690, pitchEnd: 340, curve: 0.72, timbre: "warm" },
      { start: 0.006, length: 0.074, attack: 0.009, level: 0.048, pitchStart: 250, pitchEnd: 140, curve: 0.82, timbre: "thump" }
    ]
  },
  rise: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.125, attack: 0.022, level: 0.32, pitchStart: 950, pitchEnd: 4100, curve: 0.65, q: 1.5 },
      { start: 0.015, length: 0.095, attack: 0.016, level: 0.16, pitchStart: 420, pitchEnd: 1450, curve: 0.75, q: 1.1 }
    ],
    tones: [
      { start: 0.012, length: 0.112, attack: 0.018, level: 0.082, pitchStart: 340, pitchEnd: 1080, curve: 0.75, timbre: "warm" },
      { start: 0.024, length: 0.095, attack: 0.015, level: 0.036, pitchStart: 780, pitchEnd: 1620, curve: 0.8, timbre: "metallic" }
    ]
  },
  downstroke: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.148, attack: 0.022, level: 0.36, pitchStart: 2950, pitchEnd: 1120, curve: 0.72, q: 1.3 },
      { start: 0.018, length: 0.125, attack: 0.018, level: 0.22, pitchStart: 920, pitchEnd: 340, curve: 0.8, q: 1.0 }
    ],
    tones: [
      { start: 0.010, length: 0.118, attack: 0.016, level: 0.092, pitchStart: 720, pitchEnd: 235, curve: 0.65, timbre: "warm" },
      { start: 0.018, length: 0.110, attack: 0.012, level: 0.068, pitchStart: 280, pitchEnd: 112, curve: 0.7, timbre: "thump" }
    ]
  },

  // Heavy physical impacts — crisp transient snap + deep sub thump + bronze/steel ring
  impact: {
    variation: 0.065,
    noise: [
      { start: 0, length: 0.024, attack: 0.001, level: 0.38, pitchStart: 3200, pitchEnd: 1600, curve: 0.5, q: 1.2 },
      { start: 0.002, length: 0.086, attack: 0.004, level: 0.34, pitchStart: 1450, pitchEnd: 680, curve: 0.65, q: 1.3 }
    ],
    tones: [
      { start: 0, length: 0.085, attack: 0.003, level: 0.24, pitchStart: 265, pitchEnd: 78, curve: 0.45, timbre: "thump" },
      { start: 0.003, length: 0.098, attack: 0.003, level: 0.085, pitchStart: 1380, pitchEnd: 1190, curve: 0.6, timbre: "metallic" }
    ]
  },
  riseImpact: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.028, attack: 0.001, level: 0.40, pitchStart: 3600, pitchEnd: 1850, curve: 0.5, q: 1.25 },
      { start: 0.003, length: 0.098, attack: 0.005, level: 0.36, pitchStart: 1850, pitchEnd: 820, curve: 0.65, q: 1.35 }
    ],
    tones: [
      { start: 0, length: 0.105, attack: 0.003, level: 0.24, pitchStart: 310, pitchEnd: 92, curve: 0.48, timbre: "thump" },
      { start: 0.004, length: 0.125, attack: 0.004, level: 0.105, pitchStart: 1620, pitchEnd: 1410, curve: 0.65, timbre: "metallic" }
    ]
  },
  slam: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.036, attack: 0.001, level: 0.44, pitchStart: 2800, pitchEnd: 1100, curve: 0.5, q: 1.1 },
      { start: 0.004, length: 0.155, attack: 0.006, level: 0.38, pitchStart: 1050, pitchEnd: 380, curve: 0.6, q: 1.2 },
      { start: 0.020, length: 0.165, attack: 0.010, level: 0.24, pitchStart: 420, pitchEnd: 180, curve: 0.7, q: 1.0 }
    ],
    tones: [
      { start: 0, length: 0.195, attack: 0.003, level: 0.32, pitchStart: 195, pitchEnd: 52, curve: 0.42, timbre: "thump" },
      { start: 0.004, length: 0.185, attack: 0.005, level: 0.11, pitchStart: 1120, pitchEnd: 960, curve: 0.7, timbre: "metallic" },
      { start: 0.008, length: 0.165, attack: 0.006, level: 0.055, pitchStart: 2150, pitchEnd: 1980, curve: 0.7, timbre: "metallic" }
    ]
  },
  hurt: {
    variation: 0.05,
    noise: [
      { start: 0, length: 0.028, attack: 0.001, level: 0.34, pitchStart: 2200, pitchEnd: 850, curve: 0.5, q: 1.2 },
      { start: 0.003, length: 0.115, attack: 0.004, level: 0.28, pitchStart: 920, pitchEnd: 410, curve: 0.65, q: 1.15 }
    ],
    tones: [
      { start: 0, length: 0.115, attack: 0.003, level: 0.26, pitchStart: 235, pitchEnd: 74, curve: 0.48, timbre: "thump" },
      { start: 0.008, length: 0.125, attack: 0.006, level: 0.08, pitchStart: 980, pitchEnd: 740, curve: 0.7, timbre: "metallic" }
    ]
  },

  // Movement & Paladin skills
  dodge: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.125, attack: 0.012, level: 0.28, pitchStart: 1450, pitchEnd: 3750, curve: 0.6, q: 1.4 },
      { start: 0, length: 0.062, attack: 0.004, level: 0.22, pitchStart: 420, pitchEnd: 960, curve: 0.7, q: 1.1 }
    ],
    tones: [
      { start: 0, length: 0.082, attack: 0.006, level: 0.085, pitchStart: 390, pitchEnd: 165, curve: 0.55, timbre: "warm" }
    ]
  },
  rush: {
    variation: 0.04,
    noise: [
      { start: 0, length: 0.245, attack: 0.022, level: 0.32, pitchStart: 440, pitchEnd: 1920, curve: 0.62, q: 1.25 },
      { start: 0.015, length: 0.185, attack: 0.016, level: 0.20, pitchStart: 1200, pitchEnd: 2650, curve: 0.75, q: 1.4 }
    ],
    tones: [
      { start: 0.025, length: 0.21, attack: 0.014, level: 0.18, pitchStart: 220, pitchEnd: 68, curve: 0.55, timbre: "thump" },
      { start: 0.035, length: 0.18, attack: 0.012, level: 0.075, pitchStart: 540, pitchEnd: 310, curve: 0.7, timbre: "metallic" }
    ]
  },
  bell: {
    variation: 0.025,
    noise: [
      { start: 0, length: 0.042, attack: 0.002, level: 0.30, pitchStart: 1900, pitchEnd: 620, curve: 0.5, q: 1.1 },
      { start: 0.005, length: 0.165, attack: 0.008, level: 0.20, pitchStart: 340, pitchEnd: 140, curve: 0.65, q: 1.0 }
    ],
    tones: [
      { start: 0, length: 0.26, attack: 0.004, level: 0.24, pitchStart: 148, pitchEnd: 62, curve: 0.45, timbre: "thump" },
      { start: 0.006, length: 0.42, attack: 0.006, level: 0.12, pitchStart: 495, pitchEnd: 486, curve: 0.8, timbre: "metallic" },
      { start: 0.014, length: 0.34, attack: 0.008, level: 0.068, pitchStart: 742, pitchEnd: 734, curve: 0.8, timbre: "metallic" }
    ]
  },

  // Wizard attacks & skills
  bolt: {
    variation: 0.07,
    noise: [
      { start: 0, length: 0.078, attack: 0.006, level: 0.22, pitchStart: 2200, pitchEnd: 4200, curve: 0.6, q: 1.6, crackle: 0.18 }
    ],
    tones: [
      { start: 0, length: 0.092, attack: 0.005, level: 0.11, pitchStart: 940, pitchEnd: 440, curve: 0.55, timbre: "crystal" },
      { start: 0.008, length: 0.074, attack: 0.006, level: 0.062, pitchStart: 1480, pitchEnd: 880, curve: 0.65, timbre: "warm" }
    ]
  },
  dashBolt: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.095, attack: 0.004, level: 0.28, pitchStart: 2800, pitchEnd: 5200, curve: 0.55, q: 1.7, crackle: 0.22 }
    ],
    tones: [
      { start: 0, length: 0.105, attack: 0.004, level: 0.13, pitchStart: 1260, pitchEnd: 520, curve: 0.48, timbre: "crystal" },
      { start: 0.005, length: 0.088, attack: 0.005, level: 0.072, pitchStart: 420, pitchEnd: 190, curve: 0.6, timbre: "thump" }
    ]
  },
  boltImpact: {
    variation: 0.07,
    noise: [
      { start: 0, length: 0.032, attack: 0.001, level: 0.30, pitchStart: 3600, pitchEnd: 1700, curve: 0.5, q: 1.5, crackle: 0.28 },
      { start: 0.004, length: 0.072, attack: 0.004, level: 0.20, pitchStart: 1650, pitchEnd: 820, curve: 0.65, q: 1.3 }
    ],
    tones: [
      { start: 0, length: 0.076, attack: 0.003, level: 0.16, pitchStart: 340, pitchEnd: 118, curve: 0.45, timbre: "thump" },
      { start: 0.002, length: 0.094, attack: 0.003, level: 0.095, pitchStart: 1320, pitchEnd: 790, curve: 0.6, timbre: "crystal" }
    ]
  },
  cinder: {
    variation: 0.065,
    noise: [
      { start: 0, length: 0.125, attack: 0.008, level: 0.30, pitchStart: 1550, pitchEnd: 3800, curve: 0.62, q: 1.35, crackle: 0.36 },
      { start: 0.006, length: 0.095, attack: 0.006, level: 0.20, pitchStart: 620, pitchEnd: 1280, curve: 0.7, q: 1.1 }
    ],
    tones: [
      { start: 0, length: 0.115, attack: 0.006, level: 0.12, pitchStart: 780, pitchEnd: 310, curve: 0.55, timbre: "flame" },
      { start: 0.008, length: 0.092, attack: 0.006, level: 0.068, pitchStart: 310, pitchEnd: 148, curve: 0.6, timbre: "thump" }
    ]
  },
  frost: {
    variation: 0.035,
    noise: [
      { start: 0, length: 0.048, attack: 0.002, level: 0.34, pitchStart: 4200, pitchEnd: 2100, curve: 0.5, q: 1.7, crackle: 0.42 },
      { start: 0.010, length: 0.265, attack: 0.016, level: 0.26, pitchStart: 2600, pitchEnd: 920, curve: 0.7, q: 1.4, crackle: 0.25 }
    ],
    tones: [
      { start: 0, length: 0.165, attack: 0.004, level: 0.20, pitchStart: 220, pitchEnd: 72, curve: 0.45, timbre: "thump" },
      { start: 0.004, length: 0.34, attack: 0.005, level: 0.11, pitchStart: 1560, pitchEnd: 1390, curve: 0.75, timbre: "crystal" },
      { start: 0.018, length: 0.29, attack: 0.008, level: 0.075, pitchStart: 2340, pitchEnd: 2080, curve: 0.75, timbre: "crystal" }
    ]
  },
  orbFinisher: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.052, attack: 0.003, level: 0.30, pitchStart: 1950, pitchEnd: 4200, curve: 0.58, q: 1.55, crackle: 0.28 },
      { start: 0.012, length: 0.195, attack: 0.014, level: 0.24, pitchStart: 1120, pitchEnd: 2950, curve: 0.68, q: 1.45, crackle: 0.20 }
    ],
    tones: [
      { start: 0, length: 0.185, attack: 0.004, level: 0.24, pitchStart: 245, pitchEnd: 68, curve: 0.46, timbre: "thump" },
      { start: 0.006, length: 0.22, attack: 0.010, level: 0.125, pitchStart: 860, pitchEnd: 1780, curve: 0.62, timbre: "crystal" },
      { start: 0.022, length: 0.24, attack: 0.012, level: 0.078, pitchStart: 1720, pitchEnd: 1120, curve: 0.72, timbre: "crystal" }
    ]
  },
  forceWall: {
    variation: 0.05,
    noise: [
      { start: 0, length: 0.265, attack: 0.018, level: 0.34, pitchStart: 420, pitchEnd: 1680, curve: 0.62, q: 1.25, crackle: 0.42 },
      { start: 0.012, length: 0.24, attack: 0.016, level: 0.24, pitchStart: 2400, pitchEnd: 4400, curve: 0.68, q: 1.55, crackle: 0.46 }
    ],
    tones: [
      { start: 0, length: 0.20, attack: 0.008, level: 0.20, pitchStart: 185, pitchEnd: 66, curve: 0.5, timbre: "thump" },
      { start: 0.008, length: 0.23, attack: 0.014, level: 0.115, pitchStart: 360, pitchEnd: 148, curve: 0.62, timbre: "flame" },
      { start: 0.014, length: 0.21, attack: 0.010, level: 0.088, pitchStart: 940, pitchEnd: 620, curve: 0.7, timbre: "crystal" }
    ]
  },
  starfall: {
    variation: 0.03,
    noise: [
      { start: 0, length: 0.24, attack: 0.038, level: 0.14, pitchStart: 1800, pitchEnd: 4600, curve: 0.72, q: 1.8 }
    ],
    tones: [
      { start: 0, length: 0.22, attack: 0.014, level: 0.095, pitchStart: 523.25, pitchEnd: 523.25, curve: 1, timbre: "chime" },
      { start: 0.058, length: 0.25, attack: 0.016, level: 0.105, pitchStart: 784, pitchEnd: 784, curve: 1, timbre: "chime" },
      { start: 0.115, length: 0.30, attack: 0.018, level: 0.092, pitchStart: 1046.5, pitchEnd: 1174.66, curve: 0.78, timbre: "crystal" }
    ]
  },
  starImpact: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.046, attack: 0.002, level: 0.42, pitchStart: 3800, pitchEnd: 1250, curve: 0.5, q: 1.25, crackle: 0.36 },
      { start: 0.006, length: 0.22, attack: 0.008, level: 0.34, pitchStart: 960, pitchEnd: 280, curve: 0.62, q: 1.15 },
      { start: 0.016, length: 0.26, attack: 0.012, level: 0.22, pitchStart: 2600, pitchEnd: 940, curve: 0.7, q: 1.5, crackle: 0.26 }
    ],
    tones: [
      { start: 0, length: 0.25, attack: 0.003, level: 0.32, pitchStart: 165, pitchEnd: 44, curve: 0.42, timbre: "thump" },
      { start: 0.006, length: 0.30, attack: 0.006, level: 0.105, pitchStart: 1480, pitchEnd: 1220, curve: 0.74, timbre: "crystal" },
      { start: 0.014, length: 0.28, attack: 0.008, level: 0.082, pitchStart: 988, pitchEnd: 940, curve: 0.8, timbre: "chime" },
      { start: 0.010, length: 0.22, attack: 0.005, level: 0.062, pitchStart: 2210, pitchEnd: 1960, curve: 0.72, timbre: "metallic" }
    ]
  },

  // Enemy tells, attacks & floor cues
  blink: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.088, attack: 0.005, level: 0.28, pitchStart: 3400, pitchEnd: 780, curve: 0.56, q: 1.65 },
      { start: 0.016, length: 0.072, attack: 0.008, level: 0.20, pitchStart: 920, pitchEnd: 3900, curve: 0.62, q: 1.6 }
    ],
    tones: [
      { start: 0, length: 0.095, attack: 0.004, level: 0.115, pitchStart: 1640, pitchEnd: 410, curve: 0.52, timbre: "crystal" },
      { start: 0.006, length: 0.072, attack: 0.005, level: 0.068, pitchStart: 420, pitchEnd: 160, curve: 0.6, timbre: "warm" }
    ]
  },
  shockwave: {
    variation: 0.035,
    noise: [
      { start: 0, length: 0.048, attack: 0.002, level: 0.34, pitchStart: 1800, pitchEnd: 520, curve: 0.52, q: 1.15 },
      { start: 0.010, length: 0.24, attack: 0.014, level: 0.26, pitchStart: 460, pitchEnd: 140, curve: 0.68, q: 1.0 }
    ],
    tones: [
      { start: 0, length: 0.28, attack: 0.004, level: 0.30, pitchStart: 132, pitchEnd: 42, curve: 0.44, timbre: "thump" },
      { start: 0.008, length: 0.36, attack: 0.008, level: 0.115, pitchStart: 330, pitchEnd: 312, curve: 0.82, timbre: "metallic" },
      { start: 0.016, length: 0.29, attack: 0.010, level: 0.065, pitchStart: 662, pitchEnd: 640, curve: 0.82, timbre: "chime" }
    ]
  },
  beam: {
    variation: 0.04,
    noise: [
      { start: 0, length: 0.205, attack: 0.008, level: 0.28, pitchStart: 2600, pitchEnd: 4800, curve: 0.58, q: 1.75, crackle: 0.32 },
      { start: 0.006, length: 0.185, attack: 0.010, level: 0.22, pitchStart: 920, pitchEnd: 1960, curve: 0.65, q: 1.45, crackle: 0.22 }
    ],
    tones: [
      { start: 0, length: 0.195, attack: 0.005, level: 0.14, pitchStart: 1520, pitchEnd: 620, curve: 0.56, timbre: "crystal" },
      { start: 0.006, length: 0.18, attack: 0.008, level: 0.11, pitchStart: 640, pitchEnd: 260, curve: 0.62, timbre: "flame" },
      { start: 0, length: 0.115, attack: 0.004, level: 0.14, pitchStart: 280, pitchEnd: 98, curve: 0.48, timbre: "thump" }
    ]
  },
  wardBlock: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.036, attack: 0.001, level: 0.28, pitchStart: 4200, pitchEnd: 2400, curve: 0.5, q: 1.8 }
    ],
    tones: [
      { start: 0, length: 0.11, attack: 0.002, level: 0.13, pitchStart: 1780, pitchEnd: 1680, curve: 0.72, timbre: "metallic" },
      { start: 0.002, length: 0.135, attack: 0.003, level: 0.092, pitchStart: 2460, pitchEnd: 2120, curve: 0.68, timbre: "crystal" },
      { start: 0, length: 0.058, attack: 0.002, level: 0.088, pitchStart: 520, pitchEnd: 280, curve: 0.5, timbre: "warm" }
    ]
  },
  shadeTell: {
    variation: 0.05,
    noise: [
      { start: 0, length: 0.086, attack: 0.014, level: 0.15, pitchStart: 720, pitchEnd: 1380, curve: 0.75, q: 1.4 }
    ],
    tones: [
      { start: 0, length: 0.098, attack: 0.010, level: 0.075, pitchStart: 295, pitchEnd: 430, curve: 0.75, timbre: "warm" }
    ]
  },
  lungeTell: {
    variation: 0.045,
    noise: [
      { start: 0, length: 0.172, attack: 0.028, level: 0.21, pitchStart: 490, pitchEnd: 1420, curve: 0.72, q: 1.35 }
    ],
    tones: [
      { start: 0.010, length: 0.165, attack: 0.022, level: 0.078, pitchStart: 165, pitchEnd: 375, curve: 0.72, timbre: "flame" },
      { start: 0.052, length: 0.095, attack: 0.014, level: 0.052, pitchStart: 540, pitchEnd: 745, curve: 0.8, timbre: "metallic" }
    ]
  },
  bite: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.084, attack: 0.002, level: 0.34, pitchStart: 2150, pitchEnd: 880, curve: 0.55, q: 1.35 }
    ],
    tones: [
      { start: 0, length: 0.068, attack: 0.003, level: 0.14, pitchStart: 460, pitchEnd: 175, curve: 0.5, timbre: "thump" }
    ]
  },
  lunge: {
    variation: 0.055,
    noise: [
      { start: 0, length: 0.155, attack: 0.012, level: 0.34, pitchStart: 980, pitchEnd: 2240, curve: 0.65, q: 1.3 }
    ],
    tones: [
      { start: 0, length: 0.132, attack: 0.010, level: 0.125, pitchStart: 390, pitchEnd: 128, curve: 0.55, timbre: "warm" }
    ]
  },
  spit: {
    variation: 0.06,
    noise: [
      { start: 0, length: 0.118, attack: 0.010, level: 0.21, pitchStart: 920, pitchEnd: 1580, curve: 0.65, q: 1.5, crackle: 0.16 }
    ],
    tones: [
      { start: 0.008, length: 0.155, attack: 0.014, level: 0.065, pitchStart: 690, pitchEnd: 285, curve: 0.62, timbre: "warm" }
    ]
  },
  hex: {
    variation: 0.045,
    noise: [
      { start: 0.024, length: 0.155, attack: 0.010, level: 0.26, pitchStart: 460, pitchEnd: 1850, curve: 0.65, q: 1.3, crackle: 0.22 }
    ],
    tones: [
      { start: 0, length: 0.225, attack: 0.016, level: 0.115, pitchStart: 880, pitchEnd: 142, curve: 0.58, timbre: "flame" },
      { start: 0.030, length: 0.210, attack: 0.012, level: 0.095, pitchStart: 182, pitchEnd: 74, curve: 0.55, timbre: "thump" }
    ]
  },
  mend: {
    variation: 0.015,
    noise: [
      { start: 0, length: 0.16, attack: 0.032, level: 0.08, pitchStart: 1200, pitchEnd: 2400, curve: 0.8, q: 1.7 }
    ],
    tones: [
      { start: 0, length: 0.175, attack: 0.016, level: 0.082, pitchStart: 440, pitchEnd: 440, curve: 1, timbre: "chime" },
      { start: 0.072, length: 0.215, attack: 0.018, level: 0.088, pitchStart: 659, pitchEnd: 659, curve: 1, timbre: "chime" }
    ]
  },
  shadeFall: {
    variation: 0.06,
    noise: [
      { start: 0.025, length: 0.178, attack: 0.014, level: 0.20, pitchStart: 1120, pitchEnd: 480, curve: 0.72, q: 1.3 }
    ],
    tones: [
      { start: 0.018, length: 0.168, attack: 0.010, level: 0.115, pitchStart: 490, pitchEnd: 132, curve: 0.62, timbre: "warm" }
    ]
  },
  wave: {
    variation: 0,
    noise: [],
    tones: [
      { start: 0, length: 0.18, attack: 0.012, level: 0.082, pitchStart: 392, pitchEnd: 392, curve: 1, timbre: "chime" },
      { start: 0.078, length: 0.24, attack: 0.014, level: 0.094, pitchStart: 523.25, pitchEnd: 523.25, curve: 1, timbre: "chime" },
      { start: 0.145, length: 0.28, attack: 0.016, level: 0.056, pitchStart: 784, pitchEnd: 784, curve: 1, timbre: "chime" }
    ]
  }
};

export const soundNames = Object.keys(EFFECTS);

const TIMBRE_PARTIALS = {
  warm: [[1, 1, 1], [2, 0.34, 1.35], [3, 0.14, 1.8]],
  thump: [[1, 1, 1], [1.5, 0.22, 1.6], [2.4, 0.10, 2.2]],
  metallic: [[1, 1, 1], [2.02, 0.48, 1.4], [2.76, 0.30, 1.9], [4.07, 0.18, 2.5]],
  crystal: [[1, 1, 1], [2.0, 0.42, 1.2], [3.01, 0.28, 1.5], [4.98, 0.16, 2.1]],
  flame: [[1, 1, 1], [1.99, 0.46, 1.2], [3.02, 0.26, 1.5], [4.01, 0.14, 1.9]],
  chime: [[1, 1, 1], [2, 0.26, 1.5], [3, 0.10, 2.1]]
};

function mixNoiseLayer(samples, sampleRate, layer, variantIndex, detuneStep) {
  const { start, length, attack, level, pitchStart, pitchEnd, curve = 0.7, q = 1.3, crackle = 0 } = layer;
  const firstSample = Math.round(start * sampleRate);
  const frames = Math.round(length * sampleRate);
  const tau = 2 * Math.PI;
  const detune = 1 + detuneStep * 0.03;
  let low1 = 0;
  let low2 = 0;
  let high1 = 0;
  let high2 = 0;
  let random = (0x4fc3192a ^ Math.round(pitchStart * 65536) ^ Math.imul(variantIndex + 1, 0x9e3779b1)) >>> 0;
  for (let frame = 0; frame < frames && firstSample + frame < samples.length; frame++) {
    const age = frame / sampleRate;
    const fraction = age / length;
    const pitch = pitchStart * detune * (pitchEnd / pitchStart) ** (fraction ** curve);
    const envelope = age < attack ? (age / attack) ** 0.75 : ((length - age) / (length - attack)) ** 2.35;
    random = (Math.imul(1664525, random) + 1013904223) >>> 0;
    let noise = random / 0x80000000 - 1;
    if (crackle > 0) {
      random = (Math.imul(1664525, random) + 1013904223) >>> 0;
      const gate = random / 0x100000000;
      if (gate < crackle * 0.12) noise *= 2.4;
    }
    const lowAlpha = 1 - Math.exp(-tau * Math.min(pitch / q, sampleRate * 0.42) / sampleRate);
    const highAlpha = 1 - Math.exp(-tau * Math.min(pitch * q, sampleRate * 0.45) / sampleRate);
    low1 += (noise - low1) * lowAlpha;
    low2 += (low1 - low2) * lowAlpha;
    high1 += (noise - high1) * highAlpha;
    high2 += (high1 - high2) * highAlpha;
    samples[firstSample + frame] += (high2 - low2) * envelope * level;
  }
}

function mixToneLayer(samples, sampleRate, layer, detuneStep) {
  const { start, length, attack, level, pitchStart, pitchEnd, curve = 0.7, timbre = "warm" } = layer;
  const firstSample = Math.round(start * sampleRate);
  const frames = Math.round(length * sampleRate);
  const tau = 2 * Math.PI;
  const partials = TIMBRE_PARTIALS[timbre] ?? TIMBRE_PARTIALS.warm;
  const phases = partials.map(() => 0);
  const detune = 1 + detuneStep * 0.015;
  const norm = partials.reduce((sum, [, amp]) => sum + amp, 0);
  for (let frame = 0; frame < frames && firstSample + frame < samples.length; frame++) {
    const age = frame / sampleRate;
    const fraction = age / length;
    const pitch = pitchStart * detune * (pitchEnd / pitchStart) ** (fraction ** curve);
    const baseEnv = age < attack ? (age / attack) ** 0.7 : ((length - age) / (length - attack)) ** 2.25;
    let signal = 0;
    for (let i = 0; i < partials.length; i++) {
      const [ratio, amp, decay] = partials[i];
      const freq = pitch * ratio;
      if (freq >= sampleRate * 0.45) continue;
      phases[i] += tau * freq / sampleRate;
      const partialEnv = age < attack ? baseEnv : ((length - age) / (length - attack)) ** (2.25 * decay);
      signal += Math.sin(phases[i]) * amp * partialEnv;
    }
    const shaped = timbre === "thump" || timbre === "flame"
      ? Math.tanh((signal / norm) * 1.45) / 1.15
      : signal / norm;
    samples[firstSample + frame] += shaped * level;
  }
}

export function renderEffectSamples(kind, sampleRate = 44100, variantIndex = 0) {
  if (!Object.hasOwn(EFFECTS, kind)) return null;
  const effect = EFFECTS[kind];
  const allLayers = [...effect.noise, ...effect.tones];
  const duration = Math.max(...allLayers.map(({ start, length }) => start + length));
  const samples = new Float32Array(Math.ceil(duration * sampleRate));
  const detuneStep = effect.variation > 0 ? [0, -1, 1][((variantIndex % 3) + 3) % 3] : 0;
  for (const layer of effect.noise) mixNoiseLayer(samples, sampleRate, layer, variantIndex, detuneStep);
  for (const layer of effect.tones) mixToneLayer(samples, sampleRate, layer, detuneStep);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh(samples[i] * 1.18);
  return samples;
}

export function createArenaAudio({
  AudioContextImpl = globalThis.AudioContext,
  storage = globalThis.localStorage,
  random = Math.random
} = {}) {
  const preferenceKey = "moss-and-mace-sound";
  let context;
  let output;
  let enabled = true;
  let pending;
  const buffers = new Map();
  const playCounters = new Map();
  const voices = new Set();
  try {
    enabled = storage?.getItem?.(preferenceKey) !== "muted";
  } catch {
    // Keep the default when the browser blocks storage.
  }

  function getBuffer(kind, variantIndex) {
    const key = `${kind}:${variantIndex}`;
    if (buffers.has(key)) return buffers.get(key);
    const sampleRate = context.sampleRate;
    const samples = renderEffectSamples(kind, sampleRate, variantIndex);
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    buffer.getChannelData(0).set(samples);
    buffers.set(key, buffer);
    return buffer;
  }

  async function resume() {
    context ??= new AudioContextImpl();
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
      storage?.setItem?.(preferenceKey, enabled ? "on" : "muted");
    } catch {
      // The setting still applies for this session.
    }
    updateVolume();
    return unlock();
  }

  function play(kind) {
    if (!enabled || context?.state !== "running" || !Object.hasOwn(EFFECTS, kind)) return;
    const effect = EFFECTS[kind];
    const variation = effect.variation ?? 0;
    const count = playCounters.get(kind) ?? 0;
    playCounters.set(kind, count + 1);
    const variantIndex = variation > 0 ? count % 3 : 0;
    const voice = context.createBufferSource();
    voice.buffer = getBuffer(kind, variantIndex);
    if (variation > 0 && voice.playbackRate) {
      voice.playbackRate.value = 1 + (random() - 0.5) * 2 * variation;
    }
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
}

export const arenaAudio = createArenaAudio();
