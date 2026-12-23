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
  gateWarden: { label: "Gate Warden", health: 188, speed: 39, frontalArmor: 0.65 },
  rootbinder: { label: "Rootbinder", health: 226, speed: 36 },
  keeper: { label: "Tower Keeper", health: 318, speed: 42, frontalArmor: 0.73 },
  glassSentinel: { label: "Glass Sentinel", health: 360, speed: 41, frontalArmor: 0.78 }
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
  mend: { setup: 115, windup: 1.30, recovery: 1.42, heal: 18, uses: 3,
    tell: "shadeTell", sound: "wave" },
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
    windup: 1.50, recovery: 1.65, speed: 335, damage: 72, tell: "lungeTell", sound: "slam" }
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
const themes = ["moss-court", "flooded-cloister", "lantern-foundry", "glass-conservatory"];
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
  { name: "Glass Sentinel", timeBudget: 105, phases: glassSentinel, spawns: [spawn("glassSentinel", 315, 125)] }
].map((floor, index) => ({ ...floor, theme: themes[Math.floor(index / 5)] }));

const skillCooldown = 10;
export const skills = {
  rush: { label: "Shield Rush", cooldown: skillCooldown, damage: 16, reach: 80, duration: 0.24,
    push: 115, stagger: 0.25, halfWidth: 22, shieldOffset: 15, buffer: 0.34 },
  bell: { label: "Bellbreaker", cooldown: skillCooldown, damage: 28, reach: 53, duration: 0.50, push: 88, stagger: 0.45 },
  dodge: { duration: 0.17, distance: 34, buffer: 0.22 },
  dashAttack: { duration: 0.22, contact: 0.28, wind: 0.12, range: 36, halfAngle: 1.15,
    damage: 11, push: 44, advance: 8, pause: 0.032, sound: "sweep", impact: "impact" }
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
  const speed = Math.round(30 * clamp(1 - elapsedSeconds / budgetSeconds));
  const healthBonus = Math.round(20 * clamp(health / maxHealth));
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
