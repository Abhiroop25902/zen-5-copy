export type HeroClass = "paladin" | "wizard";
export type SkillSlot = "rush" | "bell";
export type SkillId = "rush" | "bell" | "cinder" | "frost";

export interface AttackSpec {
  duration: number;
  contact: number;
  wind: number;
  range: number;
  damage: number;
  push: number;
  advance: number;
  pause: number;
  sound: string;
  impact: string;
  halfAngle?: number;
  ranged?: boolean;
  speed?: number;
  radius?: number;
  stagger?: number;
  finisher?: boolean;
  followupStep?: number;
}

export interface ClassSpec {
  label: string;
  healthScale: number;
  speed: number;
  skills: Record<SkillSlot, SkillId>;
  attacks: AttackSpec[];
  dashAttack: AttackSpec;
}

export const enemyTypes = {
  shade: { label: "Shade", health: 30, speed: 38, attacks: ["bite", "lunge"] },
  runner: { label: "Runner", health: 34, speed: 57, attacks: ["lunge"] },
  spitter: { label: "Spitter", health: 38, speed: 43, attacks: ["spit"] },
  warden: { label: "Warden", health: 125, speed: 34, attacks: ["charge"], frontalArmor: 0.48 },
  hexer: { label: "Hexer", health: 64, speed: 33, attacks: ["hex"] },
  stonebreaker: { label: "Stonebreaker", health: 63, speed: 35, attacks: ["stoneSlam", "lunge"] },
  twinRunner: { label: "Twin Runner", health: 43, speed: 59, attacks: ["lunge", "quickLunge"] },
  sapSower: { label: "Sap Sower", health: 48, speed: 35, attacks: ["sap"] },
  mender: { label: "Moss Mender", health: 35, speed: 46, attacks: ["mend", "bite"] },
  volleySpitter: { label: "Volley Spitter", health: 54, speed: 45, attacks: ["splitSpit", "spit"] },
  eliteStonebreaker: { label: "Elite Stonebreaker", health: 86, speed: 40, attacks: ["stoneSlam", "quickLunge"] },
  ashCaster: { label: "Ash Caster", health: 74, speed: 35, attacks: ["ashHex", "ashenVolley"] },
  belfryLancer: { label: "Belfry Lancer", health: 92, speed: 44, attacks: ["lanceThrust", "quickLunge"], frontalArmor: 0.55 },
  gateWarden: { label: "Gate Warden", health: 188, speed: 39, frontalArmor: 0.65 },
  rootbinder: { label: "Rootbinder", health: 226, speed: 36 },
  keeper: { label: "Tower Keeper", health: 318, speed: 42, frontalArmor: 0.73 },
  glassSentinel: { label: "Glass Sentinel", health: 360, speed: 41, frontalArmor: 0.78 },
  ashenRegent: { label: "Ashen Regent", health: 400, speed: 42, frontalArmor: 0.75 }
};

export const enemyAttacks = {
  bite: { setup: 20, reach: 25, halfAngle: 0.94, windup: 0.32, recovery: 0.72,
    leap: 24, damage: 10, tell: "shadeTell", sound: "bite" },
  lunge: { setup: 29, reach: 39, halfAngle: 0.52, windup: 0.55, recovery: 0.97,
    leap: 82, damage: 14, tell: "lungeTell", sound: "lunge" },
  quickLunge: { setup: 33, reach: 42, halfAngle: 0.63, windup: 0.43, recovery: 1.05,
    leap: 56, damage: 16, tell: "lungeTell", sound: "lunge" },
  spit: { setup: 128, reach: 150, lane: 8, windup: 0.72, recovery: 1.52,
    keepAway: 58, damage: 11, tell: "shadeTell", sound: "spit" },
  splitSpit: { kind: "spit", setup: 132, reach: 156, lane: 8, windup: 0.85, recovery: 1.25,
    spread: [-0.22, 0.22], shotDelay: 0.24, keepAway: 55, damage: 13, tell: "shadeTell", sound: "spit" },
  charge: { setup: 80, reach: 92, lane: 14, windup: 0.86, recovery: 1.55,
    damage: 19, speed: 245, tell: "lungeTell", sound: "rush" },
  hex: { setup: 160, radius: 23, windup: 1.02, recovery: 1.84,
    keepAway: 65, damage: 17, tell: "lungeTell", sound: "hex" },
  stoneSlam: { kind: "hex", target: "self", setup: 35, radius: 38, windup: 0.78, recovery: 1.20,
    damage: 20, tell: "lungeTell", sound: "slam" },
  sap: { kind: "hazard", setup: 116, radius: 22, windup: 0.94, recovery: 1.42,
    keepAway: 53, lifetime: 2.1, damage: 15, tell: "shadeTell", sound: "hex" },
  ashHex: { kind: "hazard", setup: 145, radius: 26, windup: 0.88, recovery: 1.35,
    keepAway: 62, lifetime: 2.3, damage: 18, tell: "shadeTell", sound: "hex" },
  lanceThrust: { kind: "heavyLane", setup: 98, reach: 112, lane: 13, windup: 0.72, recovery: 1.18,
    speed: 300, damage: 22, tell: "lungeTell", sound: "rush" },
  mend: { setup: 115, windup: 1.30, recovery: 1.42, heal: 18, uses: 3,
    tell: "shadeTell", sound: "mend" },
  wardenSweep: { setup: 35, reach: 40, halfAngle: 1.42, windup: 0.59,
    recovery: 1.07, leap: 20, damage: 18, tell: "lungeTell", sound: "slam" },
  wardenCharge: { kind: "heavyLane", heavy: true, setup: 112, reach: 132, lane: 19, windup: 1.45,
    recovery: 1.28, speed: 310, damage: 43, tell: "lungeTell", sound: "rush" },
  wardenReturn: { kind: "heavyLane", setup: 93, reach: 105, lane: 17, windup: 0.82,
    recovery: 1.42, speed: 295, damage: 24, tell: "lungeTell", sound: "rush" },
  seed: { kind: "spit", setup: 126, reach: 174, lane: 8, windup: 0.86, recovery: 1.08,
    projectileSpeed: 111, damage: 15, tell: "shadeTell", sound: "spit" },
  rootBurst: { kind: "hex", heavy: true, target: "self", setup: 60, radius: 66,
    windup: 1.55, recovery: 1.45, damage: 57, tell: "lungeTell", sound: "slam" },
  rootMark: { kind: "hex", setup: 145, radius: 25, windup: 0.74, recovery: 0.46,
    damage: 19, tell: "shadeTell", sound: "hex" },
  keeperVolley: { kind: "spit", setup: 155, reach: 245, lane: 8, windup: 0.94,
    recovery: 0.81, spread: [-0.43, 0, 0.43], projectileSpeed: 133, damage: 17,
    tell: "shadeTell", sound: "spit" },
  keeperSwipe: { setup: 33, reach: 40, halfAngle: 1.50, windup: 0.68,
    recovery: 1.0, leap: 28, damage: 22, tell: "lungeTell", sound: "slam" },
  keeperLunge: { kind: "heavyLane", setup: 105, reach: 114, lane: 16, windup: 0.78,
    recovery: 1.13, speed: 310, damage: 28, tell: "lungeTell", sound: "rush" },
  keeperCharge: { kind: "heavyLane", heavy: true, setup: 122, reach: 154, lane: 26,
    windup: 1.60, recovery: 1.60, speed: 345, damage: 80, tell: "lungeTell", sound: "slam" },
  sentinelVolley: { kind: "spit", setup: 155, reach: 218, lane: 8, windup: 1.02,
    recovery: 0.95, spread: [-0.41, 0, 0.41], projectileSpeed: 145, damage: 18,
    tell: "shadeTell", sound: "spit" },
  sentinelFan: { kind: "spit", setup: 155, reach: 218, lane: 8, windup: 1.14,
    recovery: 0.98, spread: [0, -0.32, 0.32, -0.63, 0.63], shotDelay: 0.10,
    projectileSpeed: 145, damage: 18, tell: "shadeTell", sound: "spit" },
  sentinelCharge: { kind: "heavyLane", heavy: true, setup: 126, reach: 162, lane: 25,
    windup: 1.50, recovery: 1.65, speed: 335, damage: 72, tell: "lungeTell", sound: "slam" },
  ashenVolley: { kind: "spit", setup: 160, reach: 230, lane: 8, windup: 0.94,
    recovery: 0.90, spread: [-0.36, 0, 0.36], projectileSpeed: 150, damage: 19,
    tell: "shadeTell", sound: "spit" },
  ashenFan: { kind: "spit", setup: 160, reach: 230, lane: 8, windup: 1.08,
    recovery: 0.96, spread: [0, -0.34, 0.34, -0.68, 0.68], shotDelay: 0.10,
    projectileSpeed: 152, damage: 19, tell: "shadeTell", sound: "spit" },
  ashenDash: { kind: "heavyLane", setup: 118, reach: 134, lane: 18, windup: 0.76,
    recovery: 1.14, speed: 325, damage: 28, tell: "lungeTell", sound: "rush" },
  ashenNova: { kind: "hex", heavy: true, target: "self", setup: 66, radius: 72,
    windup: 1.55, recovery: 1.45, damage: 76, tell: "lungeTell", sound: "slam" }
};

const spawn = (type: string, x: number, y: number) => ({ type, x, y });
const gateWarden = [
  { damageTaken: 1, moves: ["wardenSweep", "wardenCharge"] },
  { threshold: 0.32, damageTaken: 0.85, moves: ["wardenCharge", "wardenReturn", "wardenSweep"] }
];
const rootbinder = [
  { damageTaken: 1, moves: ["hex", "seed", "rootBurst"] },
  { threshold: 0.62, damageTaken: 0.9, moves: ["seed", "rootBurst", "hex"], summons: [spawn("mender", 130, 111)] },
  { threshold: 0.28, damageTaken: 0.8, moves: ["rootMark", "rootMark", "rootBurst", "seed"] }
];
const keeper = [
  { damageTaken: 1, moves: ["keeperVolley", "keeperSwipe", "hex"] },
  { threshold: 0.68, damageTaken: 0.9, moves: ["keeperCharge", "keeperVolley", "keeperSwipe"],
    summons: [spawn("mender", 136, 179), spawn("stonebreaker", 319, 188)] },
  { threshold: 0.28, damageTaken: 0.8, moves: ["keeperVolley", "keeperLunge", "keeperCharge"] }
];
const glassSentinel = [
  { damageTaken: 1, moves: ["sentinelVolley", "keeperSwipe"] },
  { threshold: 0.64, damageTaken: 0.9, moves: ["sentinelCharge", "sentinelVolley", "keeperSwipe"] },
  { threshold: 0.29, damageTaken: 0.8, moves: ["sentinelFan", "keeperSwipe", "sentinelCharge"] }
];
const ashenRegent = [
  { damageTaken: 1, moves: ["ashHex", "ashenVolley", "keeperSwipe"] },
  { threshold: 0.66, damageTaken: 0.88, moves: ["ashenNova", "ashenVolley", "ashenDash"],
    summons: [spawn("mender", 136, 174), spawn("belfryLancer", 336, 176)] },
  { threshold: 0.30, damageTaken: 0.76, moves: ["ashenDash", "ashenFan", "ashenNova"] }
];

const themes = ["moss-court", "flooded-cloister", "lantern-foundry", "glass-conservatory", "ashen-belfry"];
export const floors = [
  { name: "Shades", timeBudget: 20, spawns: [spawn("shade", 308, 149), spawn("shade", 232, 104)] },
  { name: "Runners", timeBudget: 26, spawns: [spawn("runner", 147, 116), spawn("runner", 328, 124), spawn("runner", 297, 198)] },
  { name: "Spitters", timeBudget: 28, spawns: [spawn("spitter", 172, 97), spawn("spitter", 340, 176)] },
  { name: "Stone Court", timeBudget: 33, spawns: [spawn("stonebreaker", 315, 146), spawn("shade", 177, 108)] },
  { name: "Gate Warden", timeBudget: 55, phases: gateWarden, spawns: [spawn("gateWarden", 310, 121)] },
  { name: "The Hunt", timeBudget: 38, spawns: [spawn("twinRunner", 149, 112), spawn("runner", 320, 126), spawn("spitter", 291, 193)] },
  { name: "Sap Pool", timeBudget: 40, spawns: [spawn("sapSower", 174, 104), spawn("sapSower", 325, 163), spawn("shade", 275, 202)] },
  { name: "The Retinue", timeBudget: 45, spawns: [spawn("warden", 315, 118), spawn("mender", 342, 164), spawn("runner", 149, 177)] },
  { name: "Cloister Trap", timeBudget: 47, spawns: [spawn("hexer", 306, 104), spawn("sapSower", 338, 177), spawn("twinRunner", 149, 105)] },
  { name: "Rootbinder", timeBudget: 75, phases: rootbinder, spawns: [spawn("rootbinder", 314, 122)] },
  { name: "Crossfire", timeBudget: 47, spawns: [spawn("volleySpitter", 142, 106), spawn("spitter", 340, 170), spawn("twinRunner", 273, 200)] },
  { name: "Hammer Hall", timeBudget: 50, spawns: [spawn("eliteStonebreaker", 301, 127), spawn("stonebreaker", 157, 181), spawn("mender", 337, 159)] },
  { name: "Furnace Lanes", timeBudget: 52, spawns: [spawn("volleySpitter", 304, 95), spawn("sapSower", 355, 157), spawn("eliteStonebreaker", 154, 179)] },
  { name: "The Last Guard", timeBudget: 55, spawns: [spawn("eliteStonebreaker", 321, 126), spawn("hexer", 174, 101), spawn("mender", 344, 179), spawn("twinRunner", 156, 184)] },
  { name: "Tower Keeper", timeBudget: 95, phases: keeper, spawns: [spawn("keeper", 315, 126)] },
  { name: "Glass Gallery", timeBudget: 52, spawns: [spawn("warden", 288, 151), spawn("volleySpitter", 354, 110)] },
  { name: "Opposing Lanes", timeBudget: 54,
    spawns: [spawn("volleySpitter", 143, 101), spawn("volleySpitter", 350, 191), spawn("twinRunner", 318, 111)] },
  { name: "Overgrown Bay", timeBudget: 58,
    spawns: [spawn("eliteStonebreaker", 300, 130), spawn("mender", 351, 167), spawn("sapSower", 144, 190)] },
  { name: "The Inner Court", timeBudget: 62,
    spawns: [spawn("eliteStonebreaker", 281, 152), spawn("volleySpitter", 349, 111), spawn("mender", 360, 173), spawn("hexer", 143, 117)] },
  { name: "Glass Sentinel", timeBudget: 105, phases: glassSentinel, spawns: [spawn("glassSentinel", 315, 125)] },
  { name: "Belfry Steps", timeBudget: 56,
    spawns: [spawn("belfryLancer", 296, 130), spawn("ashCaster", 356, 176), spawn("twinRunner", 146, 114)] },
  { name: "Ash Nave", timeBudget: 58,
    spawns: [spawn("ashCaster", 148, 108), spawn("ashCaster", 352, 182), spawn("belfryLancer", 308, 120)] },
  { name: "Bell Guard", timeBudget: 62,
    spawns: [spawn("belfryLancer", 290, 152), spawn("eliteStonebreaker", 338, 112), spawn("mender", 364, 174), spawn("runner", 142, 182)] },
  { name: "Cinder Watch", timeBudget: 65,
    spawns: [spawn("belfryLancer", 304, 124), spawn("ashCaster", 150, 104), spawn("volleySpitter", 356, 178), spawn("mender", 162, 192)] },
  { name: "Ashen Regent", timeBudget: 120, phases: ashenRegent, spawns: [spawn("ashenRegent", 316, 126)] }
].map((floor, index) => ({ ...floor, theme: themes[Math.floor(index / 5)] }));

const skillCooldown = 10;
export const skills = {
  rush: { label: "Shield Rush", cooldown: skillCooldown, damage: 16, reach: 80, duration: 0.24,
    push: 115, stagger: 0.25, halfWidth: 22, shieldOffset: 15, buffer: 0.34 },
  bell: { label: "Bellbreaker", cooldown: skillCooldown, damage: 28, reach: 53, duration: 0.50, push: 88, stagger: 0.45 },
  cinder: { label: "Cinder Thread", cooldown: skillCooldown, damage: 9, reach: 185, duration: 0.34,
    shots: [0.06, 0.14, 0.22], speed: 360, radius: 6, push: 22, stagger: 0.18, halfWidth: 11,
    pierce: true, interruptHits: 1, ranged: true, buffer: 0.34 },
  frost: { label: "Frost Seal", cooldown: skillCooldown, damage: 22, reach: 62, duration: 0.44,
    push: 64, stagger: 0.35, slowDuration: 3.0, slowFactor: 0.45, finisher: true },
  dodge: { duration: 0.17, distance: 34, buffer: 0.22 },
  dashAttack: { duration: 0.22, contact: 0.28, wind: 0.12, range: 36, halfAngle: 1.15,
    damage: 11, push: 44, advance: 8, pause: 0.032, sound: "sweep", impact: "impact" }
};

export const classes: Record<HeroClass, ClassSpec> = {
  paladin: {
    label: "Paladin",
    healthScale: 1,
    speed: 101,
    skills: { rush: "rush", bell: "bell" },
    attacks: [
      { duration: 0.29, contact: 0.36, wind: 0.20, range: 33, halfAngle: 1.20, damage: 8,
        push: 39, advance: 5, pause: 0.028, sound: "sweep", impact: "impact" },
      { duration: 0.33, contact: 0.36, wind: 0.22, range: 37, halfAngle: 1.20, damage: 9,
        push: 40, advance: 6, pause: 0.028, sound: "reverse", impact: "impact" },
      { duration: 0.33, contact: 0.36, wind: 0.22, range: 38, halfAngle: 1.04, damage: 10,
        push: 42, advance: 7, pause: 0.028, sound: "drive", impact: "impact" },
      { duration: 0.21, contact: 0.42, wind: 0.15, range: 37, halfAngle: 0.98, damage: 16,
        push: 37, advance: 5, pause: 0.040, sound: "rise", impact: "riseImpact", finisher: true, followupStep: 4 },
      { duration: 0.35, contact: 0.16, wind: 0.02, range: 42, halfAngle: 1.22, damage: 22,
        push: 112, advance: 6, pause: 0.054, sound: "downstroke", impact: "slam", stagger: 0.31, finisher: true }
    ],
    dashAttack: skills.dashAttack
  },
  wizard: {
    label: "Wizard",
    healthScale: 0.9,
    speed: 107,
    skills: { rush: "cinder", bell: "frost" },
    attacks: [
      { ranged: true, duration: 0.27, contact: 0.34, wind: 0.18, range: 170, speed: 280, radius: 6,
        damage: 8, push: 26, advance: 0, pause: 0.012, sound: "bolt", impact: "boltImpact" },
      { ranged: true, duration: 0.27, contact: 0.34, wind: 0.18, range: 170, speed: 285, radius: 6,
        damage: 9, push: 28, advance: 0, pause: 0.012, sound: "bolt", impact: "boltImpact" },
      { ranged: true, finisher: true, duration: 0.34, contact: 0.38, wind: 0.20, range: 180, speed: 255, radius: 8,
        damage: 15, push: 52, stagger: 0.28, advance: 0, pause: 0.024, sound: "bolt", impact: "boltImpact" }
    ],
    dashAttack: { ranged: true, duration: 0.20, contact: 0.25, wind: 0.12, range: 165, speed: 320, radius: 6,
      damage: 11, push: 36, advance: 0, pause: 0.018, sound: "dashBolt", impact: "boltImpact" }
  }
};

export const difficulties = {
  easy: { label: "Easy", health: 0.9, damage: 0.72, timing: 1.22, score: 0.8 },
  medium: { label: "Medium", health: 1, damage: 1, timing: 1, score: 1 },
  hard: { label: "Hard", health: 1.3, damage: 1.27, timing: 0.84, score: 1.25 }
};
export const bossRules = { interruptHits: 2, exposure: 1.6, bonusDamage: 1.5, transition: 0.58, retreat: 0.55 };
export const playerStats = { maxHealth: 100, critChance: 0.15, critMultiplier: 1.5 };
export const arenaView = { x: 240, y: 147, radiusX: 190, radiusY: 96 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function floorPoints(elapsedSeconds: number, budgetSeconds: number, health: number, maxHealth: number, difficulty: keyof typeof difficulties = "medium") {
  const speed = Math.round(20 * clamp(1 - elapsedSeconds / budgetSeconds));
  const healthBonus = Math.round(10 * clamp(health / maxHealth));
  return Math.round((1000 + speed + healthBonus) * difficulties[difficulty].score);
}

export function resolveDamage(base: number, stats: { critChance: number, critMultiplier: number }, roll: number) {
  const critical = roll < stats.critChance;
  const damage = Math.max(1, Math.round(base * (critical ? stats.critMultiplier : 1)));
  return { damage, critical };
}

export type Difficulty = keyof typeof difficulties;

export function scaledEnemyHealth(base: number, difficulty: Difficulty, floorIndex: number) {
  return Math.max(1, Math.round(base * difficulties[difficulty].health * (1 + 0.1 * Math.floor(floorIndex / 5))));
}
