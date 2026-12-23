export type HeroClass = "paladin" | "wizard";
export type SkillSlot = "rush" | "bell";
export type SkillId = "rush" | "bell" | "forceWall" | "starfall";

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
  homingTurn?: number;
  homingSector?: number;
  spread?: number[];
  pierce?: boolean;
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
  briarLeaper: { label: "Briar Leaper", health: 46, speed: 50, attacks: ["leapSlam", "bite"] },
  aegisKnight: { label: "Aegis Knight", health: 88, speed: 38, attacks: ["charge", "lunge"], frontalArmor: 0.50, rangedWard: 0.25 },
  gloomStalker: { label: "Gloom Stalker", health: 62, speed: 54, attacks: ["blinkStrike", "quickLunge"] },
  prismSniper: { label: "Prism Sniper", health: 58, speed: 36, attacks: ["sniperBeam"] },
  briarGuard: { label: "Briar Guard", health: 34, speed: 42, attacks: ["lunge", "bite"], frontalArmor: 0.45 },
  sporeBulb: { label: "Spore Bulb", health: 36, speed: 0, attacks: ["sporeMend", "sporePod"] },
  thornLasher: { label: "Thorn Lasher", health: 40, speed: 60, attacks: ["quickLunge", "bite"] },
  lanternWisp: { label: "Lantern Wisp", health: 34, speed: 54, attacks: ["wispBolt"] },
  cinderHound: { label: "Cinder Hound", health: 48, speed: 58, attacks: ["leapSlam", "quickLunge"] },
  mirrorShard: { label: "Mirror Shard", health: 34, speed: 0, attacks: ["shardBeam"] },
  choirAcolyte: { label: "Choir Acolyte", health: 42, speed: 42, attacks: ["mend", "ashHex"] },
  belfryShade: { label: "Belfry Shade", health: 48, speed: 56, attacks: ["blinkStrike", "quickLunge"] },
  emberHerald: { label: "Ember Herald", health: 44, speed: 40, attacks: ["heraldBeam", "ashenVolley"] },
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
  spit: { setup: 145, reach: 165, lane: 8, windup: 0.72, recovery: 1.52,
    keepAway: 58, damage: 11, tell: "shadeTell", sound: "spit" },
  splitSpit: { kind: "spit", setup: 150, reach: 170, lane: 8, windup: 0.85, recovery: 1.25,
    spread: [-0.22, 0.22], shotDelay: 0.24, keepAway: 55, damage: 13, tell: "shadeTell", sound: "spit" },
  charge: { setup: 80, reach: 92, lane: 14, windup: 0.86, recovery: 1.55,
    damage: 19, speed: 245, tell: "lungeTell", sound: "rush" },
  hex: { setup: 175, radius: 23, windup: 1.02, recovery: 1.84, lead: 0.35,
    keepAway: 65, damage: 17, tell: "lungeTell", sound: "hex" },
  stoneSlam: { kind: "hex", target: "self", setup: 35, radius: 38, windup: 0.78, recovery: 1.20,
    damage: 20, tell: "lungeTell", sound: "slam" },
  sap: { kind: "hazard", setup: 132, radius: 22, windup: 0.94, recovery: 1.42, lead: 0.30,
    keepAway: 53, lifetime: 2.1, damage: 15, tell: "shadeTell", sound: "hex" },
  ashHex: { kind: "hazard", setup: 165, radius: 26, windup: 0.88, recovery: 1.35, lead: 0.35,
    keepAway: 62, lifetime: 2.3, damage: 18, tell: "shadeTell", sound: "hex" },
  lanceThrust: { kind: "heavyLane", setup: 98, reach: 112, lane: 13, windup: 0.72, recovery: 1.18,
    speed: 300, damage: 22, tell: "lungeTell", sound: "rush" },
  leapSlam: { kind: "leapSlam", setup: 135, radius: 26, windup: 0.76, recovery: 1.25,
    leapDuration: 0.22, damage: 16, tell: "lungeTell", sound: "slam" },
  blinkStrike: { kind: "blinkStrike", setup: 155, reach: 38, halfAngle: 1.15, windup: 0.74,
    recovery: 1.28, blinkOffset: 28, damage: 17, tell: "shadeTell", sound: "blink" },
  sniperBeam: { kind: "spit", setup: 210, reach: 245, lane: 6, windup: 0.92, recovery: 1.48,
    keepAway: 85, projectileSpeed: 285, damage: 16, tell: "lungeTell", sound: "beam" },
  mend: { kind: "mend", setup: 115, windup: 1.30, recovery: 1.42, heal: 18, uses: 3,
    tell: "shadeTell", sound: "mend" },
  sporeMend: { kind: "mend", setup: 260, windup: 1.35, recovery: 1.65, heal: 14, uses: 3,
    tell: "shadeTell", sound: "mend" },
  sporePod: { kind: "spit", setup: 240, reach: 240, lane: 8, windup: 0.85, recovery: 1.55,
    projectileSpeed: 112, damage: 13, tell: "shadeTell", sound: "spit" },
  wispBolt: { kind: "spit", setup: 180, reach: 195, lane: 7, windup: 0.72, recovery: 1.35,
    keepAway: 72, projectileSpeed: 165, damage: 13, tell: "shadeTell", sound: "spit" },
  shardBeam: { kind: "spit", setup: 245, reach: 245, lane: 6, windup: 0.95, recovery: 1.50,
    projectileSpeed: 235, damage: 15, tell: "shadeTell", sound: "beam" },
  heraldBeam: { kind: "spit", setup: 215, reach: 230, lane: 7, windup: 0.88, recovery: 1.45,
    keepAway: 75, projectileSpeed: 240, damage: 17, tell: "shadeTell", sound: "beam" },
  wardenSweep: { setup: 35, reach: 40, halfAngle: 1.42, windup: 0.59,
    recovery: 1.07, leap: 20, damage: 18, tell: "lungeTell", sound: "slam" },
  wardenCharge: { kind: "heavyLane", heavy: true, setup: 112, reach: 132, lane: 19, windup: 1.45,
    recovery: 1.28, speed: 310, damage: 43, tell: "lungeTell", sound: "rush" },
  wardenReturn: { kind: "heavyLane", setup: 93, reach: 105, lane: 17, windup: 0.82,
    recovery: 1.42, speed: 295, damage: 24, tell: "lungeTell", sound: "rush" },
  wardenShockSlam: { kind: "shockwave", setup: 145, reach: 155, waveDuration: 0.72, ringBand: 10,
    windup: 0.92, recovery: 1.25, damage: 17, color: "#d8cf8a", tell: "lungeTell", sound: "shockwave" },
  seed: { kind: "spit", setup: 126, reach: 174, lane: 8, windup: 0.86, recovery: 1.08,
    projectileSpeed: 111, damage: 15, tell: "shadeTell", sound: "spit" },
  rootBurst: { kind: "hex", heavy: true, target: "self", setup: 60, radius: 66,
    windup: 1.55, recovery: 1.45, damage: 57, tell: "lungeTell", sound: "slam" },
  rootMark: { kind: "hex", setup: 145, radius: 25, windup: 0.74, recovery: 0.46,
    damage: 19, tell: "shadeTell", sound: "hex" },
  rootSnareWave: { kind: "chainMark", setup: 175, radius: 24, count: 3, interval: 0.28,
    windup: 0.72, recovery: 1.15, damage: 16, color: "#9ee67e", tell: "shadeTell", sound: "hex" },
  rootPursuit: { kind: "chainMark", setup: 185, radius: 24, count: 3, interval: 0.24,
    windup: 0.62, recovery: 1.05, damage: 18, color: "#b6f082", tell: "shadeTell", sound: "hex" },
  keeperVolley: { kind: "spit", setup: 155, reach: 245, lane: 8, windup: 0.94,
    recovery: 0.81, spread: [-0.43, 0, 0.43], projectileSpeed: 133, damage: 17,
    tell: "shadeTell", sound: "spit" },
  keeperSwipe: { setup: 33, reach: 40, halfAngle: 1.50, windup: 0.68,
    recovery: 1.0, leap: 28, damage: 22, tell: "lungeTell", sound: "slam" },
  keeperLunge: { kind: "heavyLane", setup: 105, reach: 114, lane: 16, windup: 0.78,
    recovery: 1.13, speed: 310, damage: 28, tell: "lungeTell", sound: "rush" },
  keeperCharge: { kind: "heavyLane", heavy: true, setup: 122, reach: 154, lane: 26,
    windup: 1.60, recovery: 1.60, speed: 345, damage: 80, tell: "lungeTell", sound: "slam" },
  furnaceCross: { kind: "crossWave", setup: 185, reach: 195, lane: 11,
    angles: [0, Math.PI / 2, Math.PI, -Math.PI / 2], windup: 1.02, recovery: 1.22,
    damage: 21, color: "#ffab62", tell: "lungeTell", sound: "beam" },
  furnaceXCross: { kind: "crossWave", setup: 185, reach: 195, lane: 11,
    angles: [Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4, -Math.PI / 4], windup: 0.95, recovery: 1.15,
    damage: 22, color: "#ff9b52", tell: "lungeTell", sound: "beam" },
  sentinelVolley: { kind: "spit", setup: 155, reach: 218, lane: 8, windup: 1.02,
    recovery: 0.95, spread: [-0.41, 0, 0.41], projectileSpeed: 145, damage: 18,
    tell: "shadeTell", sound: "spit" },
  sentinelFan: { kind: "spit", setup: 155, reach: 218, lane: 8, windup: 1.14,
    recovery: 0.98, spread: [0, -0.32, 0.32, -0.63, 0.63], shotDelay: 0.10,
    projectileSpeed: 145, damage: 18, tell: "shadeTell", sound: "spit" },
  sentinelCharge: { kind: "heavyLane", heavy: true, setup: 126, reach: 162, lane: 25,
    windup: 1.50, recovery: 1.65, speed: 335, damage: 72, tell: "lungeTell", sound: "slam" },
  prismBlink: { kind: "blinkStrike", setup: 185, reach: 44, halfAngle: 1.25, windup: 0.78,
    recovery: 1.15, blinkOffset: 30, damage: 22, tell: "shadeTell", sound: "blink" },
  prismRing: { kind: "shockwave", setup: 175, reach: 175, waveDuration: 0.68, ringBand: 10,
    windup: 0.90, recovery: 1.15, damage: 20, color: "#92f0e6", tell: "lungeTell", sound: "shockwave" },
  prismCross: { kind: "crossWave", setup: 195, reach: 215, lane: 9,
    angles: [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI, -2 * Math.PI / 3, -Math.PI / 3],
    windup: 1.05, recovery: 1.18, damage: 20, color: "#a8fff5", tell: "lungeTell", sound: "beam" },
  ashenVolley: { kind: "spit", setup: 160, reach: 230, lane: 8, windup: 0.94,
    recovery: 0.90, spread: [-0.36, 0, 0.36], projectileSpeed: 150, damage: 19,
    tell: "shadeTell", sound: "spit" },
  ashenFan: { kind: "spit", setup: 160, reach: 230, lane: 8, windup: 1.08,
    recovery: 0.96, spread: [0, -0.34, 0.34, -0.68, 0.68], shotDelay: 0.10,
    projectileSpeed: 152, damage: 19, tell: "shadeTell", sound: "spit" },
  ashenDash: { kind: "heavyLane", setup: 118, reach: 134, lane: 18, windup: 0.76,
    recovery: 1.14, speed: 325, damage: 28, tell: "lungeTell", sound: "rush" },
  ashenNova: { kind: "hex", heavy: true, target: "self", setup: 66, radius: 72,
    windup: 1.55, recovery: 1.45, damage: 76, tell: "lungeTell", sound: "slam" },
  bellTollRing: { kind: "shockwave", setup: 185, reach: 195, waveDuration: 0.70, ringBand: 11,
    windup: 0.94, recovery: 1.18, damage: 22, color: "#ffbd72", tell: "lungeTell", sound: "shockwave" },
  ashenSweep: { setup: 40, reach: 48, halfAngle: 1.65, windup: 0.64,
    recovery: 0.98, leap: 26, damage: 24, tell: "lungeTell", sound: "slam" },
  ashenLeapSlam: { kind: "leapSlam", setup: 165, radius: 42, windup: 0.86, recovery: 1.22,
    leapDuration: 0.24, damage: 28, tell: "lungeTell", sound: "slam" },
  regentCross: { kind: "crossWave", setup: 195, reach: 220, lane: 10,
    angles: [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI, -2 * Math.PI / 3, -Math.PI / 3],
    windup: 1.02, recovery: 1.15, damage: 24, color: "#ff9b54", tell: "lungeTell", sound: "beam" }
};

const spawn = (type: string, x: number, y: number) => ({ type, x, y });
const gateWarden = [
  { damageTaken: 1, moves: ["wardenSweep", "wardenCharge"] },
  { threshold: 0.55, damageTaken: 0.90, moves: ["wardenShockSlam", "wardenSweep", "wardenCharge"],
    summons: [spawn("briarGuard", 140, 114), spawn("briarGuard", 336, 186)] },
  { threshold: 0.25, damageTaken: 0.82, moves: ["wardenCharge", "wardenReturn", "wardenShockSlam"] }
];
const rootbinder = [
  { damageTaken: 1, moves: ["rootSnareWave", "seed", "rootBurst"] },
  { threshold: 0.62, damageTaken: 0.90, moves: ["seed", "rootBurst", "rootSnareWave"],
    summons: [spawn("sporeBulb", 122, 108), spawn("sporeBulb", 358, 186)] },
  { threshold: 0.28, damageTaken: 0.80, moves: ["rootPursuit", "rootBurst", "seed"],
    summons: [spawn("thornLasher", 148, 188)] }
];
const keeper = [
  { damageTaken: 1, moves: ["keeperSwipe", "furnaceCross", "keeperCharge"] },
  { threshold: 0.68, damageTaken: 0.90, moves: ["keeperCharge", "furnaceCross", "keeperSwipe"],
    summons: [spawn("lanternWisp", 132, 112), spawn("cinderHound", 334, 186)] },
  { threshold: 0.30, damageTaken: 0.80, moves: ["furnaceXCross", "keeperLunge", "keeperCharge"],
    summons: [spawn("lanternWisp", 136, 182), spawn("lanternWisp", 346, 112)] }
];
const glassSentinel = [
  { damageTaken: 1, moves: ["prismBlink", "sentinelVolley"] },
  { threshold: 0.64, damageTaken: 0.90, moves: ["prismRing", "sentinelCharge", "prismBlink"],
    summons: [spawn("mirrorShard", 124, 110), spawn("mirrorShard", 356, 184)] },
  { threshold: 0.29, damageTaken: 0.80, moves: ["prismBlink", "sentinelFan", "prismCross", "sentinelCharge"],
    summons: [spawn("mirrorShard", 126, 184), spawn("mirrorShard", 354, 110)] }
];
const ashenRegent = [
  { damageTaken: 1, moves: ["bellTollRing", "ashenSweep", "ashenDash"] },
  { threshold: 0.66, damageTaken: 0.88, moves: ["ashenLeapSlam", "ashenNova", "bellTollRing"],
    summons: [spawn("choirAcolyte", 132, 178), spawn("belfryShade", 342, 116)] },
  { threshold: 0.30, damageTaken: 0.76, moves: ["regentCross", "bellTollRing", "ashenNova", "ashenDash"],
    summons: [spawn("emberHerald", 138, 112), spawn("emberHerald", 348, 184)] }
];

const themes = ["moss-court", "flooded-cloister", "lantern-foundry", "glass-conservatory", "ashen-belfry"];
export const floors = [
  { name: "Shades", timeBudget: 20, spawns: [spawn("shade", 308, 149), spawn("shade", 232, 104)] },
  { name: "Runners", timeBudget: 26, spawns: [spawn("runner", 147, 116), spawn("runner", 328, 124), spawn("runner", 297, 198)] },
  { name: "Spitters", timeBudget: 28, spawns: [spawn("spitter", 172, 97), spawn("spitter", 340, 176)] },
  { name: "Stone Court", timeBudget: 33, spawns: [spawn("stonebreaker", 315, 146), spawn("briarLeaper", 168, 112)] },
  { name: "Gate Warden", timeBudget: 55, phases: gateWarden, spawns: [spawn("gateWarden", 310, 121)] },
  { name: "The Hunt", timeBudget: 38, spawns: [spawn("twinRunner", 149, 112), spawn("briarLeaper", 320, 126), spawn("spitter", 291, 193)] },
  { name: "Sap Pool", timeBudget: 40, spawns: [spawn("sapSower", 174, 104), spawn("sapSower", 325, 163), spawn("shade", 275, 202)] },
  { name: "The Retinue", timeBudget: 45, spawns: [spawn("aegisKnight", 315, 118), spawn("mender", 342, 164), spawn("runner", 149, 177)] },
  { name: "Cloister Trap", timeBudget: 47, spawns: [spawn("hexer", 306, 104), spawn("briarLeaper", 338, 177), spawn("aegisKnight", 149, 105)] },
  { name: "Rootbinder", timeBudget: 75, phases: rootbinder, spawns: [spawn("rootbinder", 314, 122)] },
  { name: "Crossfire", timeBudget: 47, spawns: [spawn("volleySpitter", 142, 106), spawn("gloomStalker", 340, 170), spawn("twinRunner", 273, 200)] },
  { name: "Hammer Hall", timeBudget: 50, spawns: [spawn("eliteStonebreaker", 301, 127), spawn("aegisKnight", 157, 181), spawn("mender", 337, 159)] },
  { name: "Furnace Lanes", timeBudget: 52, spawns: [spawn("volleySpitter", 304, 95), spawn("sapSower", 355, 157), spawn("eliteStonebreaker", 154, 179)] },
  { name: "The Last Guard", timeBudget: 55, spawns: [spawn("aegisKnight", 321, 126), spawn("hexer", 174, 101), spawn("mender", 344, 179), spawn("gloomStalker", 156, 184)] },
  { name: "Tower Keeper", timeBudget: 95, phases: keeper, spawns: [spawn("keeper", 315, 126)] },
  { name: "Glass Gallery", timeBudget: 52, spawns: [spawn("aegisKnight", 288, 151), spawn("prismSniper", 354, 110)] },
  { name: "Opposing Lanes", timeBudget: 54,
    spawns: [spawn("prismSniper", 143, 101), spawn("volleySpitter", 350, 191), spawn("gloomStalker", 318, 111)] },
  { name: "Overgrown Bay", timeBudget: 58,
    spawns: [spawn("eliteStonebreaker", 300, 130), spawn("mender", 351, 167), spawn("prismSniper", 144, 190)] },
  { name: "The Inner Court", timeBudget: 62,
    spawns: [spawn("aegisKnight", 281, 152), spawn("prismSniper", 349, 111), spawn("mender", 360, 173), spawn("gloomStalker", 143, 117)] },
  { name: "Glass Sentinel", timeBudget: 105, phases: glassSentinel, spawns: [spawn("glassSentinel", 315, 125)] },
  { name: "Belfry Steps", timeBudget: 56,
    spawns: [spawn("belfryLancer", 296, 130), spawn("ashCaster", 356, 176), spawn("gloomStalker", 146, 114)] },
  { name: "Ash Nave", timeBudget: 58,
    spawns: [spawn("ashCaster", 148, 108), spawn("prismSniper", 352, 182), spawn("belfryLancer", 308, 120)] },
  { name: "Bell Guard", timeBudget: 62,
    spawns: [spawn("belfryLancer", 290, 152), spawn("gloomStalker", 338, 112), spawn("mender", 364, 174), spawn("prismSniper", 142, 182)] },
  { name: "Cinder Watch", timeBudget: 65,
    spawns: [spawn("belfryLancer", 304, 124), spawn("ashCaster", 150, 104), spawn("prismSniper", 356, 178), spawn("gloomStalker", 162, 192)] },
  { name: "Ashen Regent", timeBudget: 120, phases: ashenRegent, spawns: [spawn("ashenRegent", 316, 126)] }
].map((floor, index) => ({ ...floor, theme: themes[Math.floor(index / 5)] }));

const skillCooldown = 10;
export const skills = {
  rush: { label: "Shield Rush", cooldown: skillCooldown, damage: 16, reach: 80, duration: 0.24,
    push: 115, stagger: 0.25, halfWidth: 22, shieldOffset: 15, buffer: 0.34 },
  bell: { label: "Bellbreaker", cooldown: skillCooldown, damage: 28, reach: 53, duration: 0.50, push: 88, stagger: 0.45 },
  forceWall: { label: "Force Wall", cooldown: skillCooldown, damage: 5, reach: 135, duration: 0.30,
    wallWidth: 54, wallDepth: 18, lifetime: 3.2, tickInterval: 0.45, push: 14, stagger: 0.14,
    slowDuration: 0.9, slowFactor: 0.42, interruptHits: 1, ranged: true, buffer: 0.34 },
  starfall: { label: "Starfall", cooldown: skillCooldown, damage: 11, shatterDamage: 16, reach: 165,
    radius: 44, duration: 0.48, iframeDuration: 0.22, strikes: [0.16, 0.28, 0.40],
    push: 58, stagger: 0.42, finisher: true },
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
    skills: { rush: "forceWall", bell: "starfall" },
    attacks: [
      { ranged: true, duration: 0.25, contact: 0.32, wind: 0.16, range: 175, speed: 270, radius: 6,
        damage: 7, push: 24, advance: 0, pause: 0.012, sound: "bolt", impact: "boltImpact",
        homingTurn: 2.8, homingSector: 0.85 },
      { ranged: true, duration: 0.25, contact: 0.32, wind: 0.16, range: 175, speed: 280, radius: 6,
        damage: 8, push: 26, advance: 0, pause: 0.012, sound: "bolt", impact: "boltImpact",
        homingTurn: 2.9, homingSector: 0.85 },
      { ranged: true, duration: 0.29, contact: 0.34, wind: 0.18, range: 170, speed: 275, radius: 5.5,
        spread: [-0.24, 0.24], damage: 6, push: 20, advance: 0, pause: 0.014, sound: "bolt", impact: "boltImpact",
        homingTurn: 3.4, homingSector: 0.95 },
      { ranged: true, finisher: true, pierce: true, duration: 0.35, contact: 0.38, wind: 0.20, range: 185, speed: 310, radius: 11,
        damage: 15, push: 56, stagger: 0.30, advance: 0, pause: 0.026, sound: "orbFinisher", impact: "boltImpact",
        homingTurn: 0.8, homingSector: 0.55 }
    ],
    dashAttack: { ranged: true, duration: 0.20, contact: 0.25, wind: 0.12, range: 165, speed: 315, radius: 6,
      damage: 10, push: 34, advance: 0, pause: 0.018, sound: "dashBolt", impact: "boltImpact",
      homingTurn: 2.5, homingSector: 0.75 }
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
