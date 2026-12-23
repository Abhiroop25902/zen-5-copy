import * as defaultTower from "./tower.ts";
import type { AttackSpec, Difficulty, HeroClass, SkillId, SkillSlot } from "./tower.ts";
import type { GameMode, UIHandlers, UIView } from "./ui.tsx";
import type { InputActions, createInput } from "./input.ts";

type Phase = { threshold?: number; damageTaken?: number; moves: string[];
  summons?: (typeof defaultTower.floors)[number]["spawns"] };
type Skill = SkillSlot;
type FloorEntry = { health: number; seed: number; cooldowns?: Record<Skill, number> };
type Run = { floor: number; score: number; heroClass: HeroClass; difficulty: Difficulty; mode: GameMode; elapsed: number;
  entry?: FloorEntry & { score: number } };
type ArenaPoint = { x: number; y: number };
type ImpactRing = ArenaPoint & { radius: number; age: number; duration: number; color: string;
  fixedRadius?: boolean; angle?: number; lane?: number };
type Afterimage = { heroClass: HeroClass; x: number; y: number; angle: number; phase: number; life: number; maxLife: number };
type PlayerProjectile = {
  x: number; y: number; originX: number; originY: number; angle: number; speed: number; left: number; radius: number; hitRadius: number;
  damage: number; push: number; stagger?: number; pause: number; impact: string; pierce: boolean;
  interruptHits?: number; finisher: boolean; kind: "bolt" | "dashBolt" | "cinder";
  skill?: Skill; skillId?: SkillId; step: number; hit: Set<any>;
};

interface GameServices {
  document: Document;
  matchMedia: typeof matchMedia;
  storage: Pick<Storage, "getItem" | "setItem">;
  mount: (handlers: UIHandlers) => { render(view: UIView): void; destroy(): void };
  makeInput: typeof createInput;
  audio: typeof import("./audio.js").arenaAudio;
  sprites: typeof import("./sprites.js");
  terrain: typeof import("./terrain.js");
  tower?: typeof defaultTower;
}

export function createGame({ document, matchMedia, storage, mount, makeInput, audio: arenaAudio,
  sprites: { drawPlayer, drawEnemy, drawSwing }, terrain, tower = defaultTower }: GameServices) {
  const { floors, enemyTypes, enemyAttacks, skills, classes, difficulties, bossRules, playerStats, floorPoints,
    resolveDamage, scaledEnemyHealth, arenaView: view } = tower;
  const ui = mount({ start: startGame, selectClass, selectDifficulty, pause: togglePause, resume: togglePause,
    advance: advanceFloor, retry: retryFloor, replay, reset: restart, unlockAudio: unlockSound,
    fullscreen: toggleFullscreen, sound(detail) { toggleSound(); if (detail > 0) focusScreen(); } });
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const canvas = get<HTMLCanvasElement>("arena");
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const continueButton = get("continue-floor");
  const retryButton = get<HTMLButtonElement>("retry");
  const replayButton = get("replay");
  const startPanel = get("start-panel");
  const startButton = get<HTMLButtonElement>("start-game");
  const resumeButton = get("resume");
  const playfield = get("playfield");
  const screen = get("screen");
  const rotatePrompt = get("rotate-prompt");
  const disposals: (() => void)[] = [];
  const listen = (target: EventTarget, name: string, handler: EventListener) => {
    target.addEventListener(name, handler);
    disposals.push(() => target.removeEventListener(name, handler));
  };
  let disposed = false;
  const skillSpecs = {
    rush: { ...skills.rush, id: "rush" as const, step: 0, wind: 0.12, contact: 0.69,
      advance: skills.rush.reach - skills.rush.shieldOffset, pause: 0.038, sound: "rush", impact: "riseImpact", finisher: true },
    bell: { ...skills.bell, id: "bell" as const, step: 2, wind: 0.24, contact: 0.57, advance: 0,
      pause: 0.060, sound: "drive", impact: "bell", finisher: true },
    cinder: { ...skills.cinder, id: "cinder" as const, step: 0, wind: 0.06, contact: 1, advance: 0,
      pause: 0.018, sound: "cinder", impact: "boltImpact", finisher: false },
    frost: { ...skills.frost, id: "frost" as const, step: 2, wind: 0.18, contact: 0.52, advance: 0,
      pause: 0.052, sound: "bolt", impact: "frost", finisher: true }
  };
  let selectedHeroClass: HeroClass = "paladin";
  let selectedDifficulty: Difficulty = "medium";
  let run: Run;
  const currentClassSpec = (heroClass: HeroClass = run?.heroClass ?? selectedHeroClass) => classes[heroClass];
  const classMaxHealth = (heroClass: HeroClass = run?.heroClass ?? selectedHeroClass) =>
    Math.max(1, Math.round(playerStats.maxHealth * classes[heroClass].healthScale));
  const slotSkillId = (slot: Skill, heroClass: HeroClass = run?.heroClass ?? selectedHeroClass): SkillId =>
    classes[heroClass].skills[slot];
  const slotSkillSpec = (slot: Skill, heroClass: HeroClass = run?.heroClass ?? selectedHeroClass) =>
    skillSpecs[slotSkillId(slot, heroClass)];

  const hud: UIView = {
    mode: "title", heroClass: selectedHeroClass, difficulty: selectedDifficulty, portrait: false,
    health: classMaxHealth(selectedHeroClass), maxHealth: classMaxHealth(selectedHeroClass),
    floor: 1, totalFloors: floors.length, enemies: 0, bossFloor: false, boss: null,
    skills: { rush: { label: slotSkillSpec("rush", selectedHeroClass).label }, bell: { label: slotSkillSpec("bell", selectedHeroClass).label } },
    cooldowns: { rush: { remaining: 0, total: skills.rush.cooldown }, bell: { remaining: 0, total: skills.bell.cooldown } },
    hints: { move: "", attack: "", rush: "", bell: "", keyboard: true }, notice: "", soundEnabled: arenaAudio.enabled,
    audioUnlock: false, fullscreenAvailable: Boolean(document.fullscreenEnabled && playfield.requestFullscreen),
    fullscreenActive: false, clear: { title: "", copy: "" },
    result: { title: "", copy: "", heroClass: "", difficulty: "", score: "", best: "",
      twentyFloorBest: "", fifteenFloorBest: "", legacyBest: "", retry: "", replay: "" }
  };
  let hudDirty = true;
  const commit = () => {
    if (disposed || !hudDirty) return;
    hudDirty = false;
    ui.render({ ...hud });
  };
  const portrait = matchMedia("(orientation: portrait)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const primaryTouch = matchMedia("(pointer: coarse)");
  const inputHints = {
    keyboard: { move: "Move with WASD or the arrow keys.", attack: "J / Space", rush: "Q", bell: "E" },
    touch: { move: "Use the left joystick to move. Double-tap or flick twice in a direction to Dodge that way.", attack: "", rush: "", bell: "" },
    gamepad: { move: "Move with the left stick or directional pad. Press the left stick to Dodge.", attack: "South", rush: "West", bell: "North" }
  };
  const groundY = 0.78;
  const riseStep = 3;
  const landStep = 4;
  const clearHeal = 18;
  const legacyScoreKey = "moss-and-mace-tower-v1-best";
  const bestScoreKey = (heroClass: HeroClass, difficulty: Difficulty) => `briar-stair-tower-v4-best-${heroClass}-${difficulty}`;
  const approaches = [0, 0, -0.95, 0.95, -1.65, 1.65];
  const hurtDuration = 0.29;
  const enemyStrikeDuration = 0.18;
  const dodgeGhostPhases = [0.08, 0.34, 0.62];
  const dodgeCurve = (u: number) => 0.72 * (1 - (1 - u) ** 2) + 0.28 * u;
  let player, enemies, boss, projectiles, hazards, particles, numbers;
  let playerProjectiles: PlayerProjectile[];
  let rings: ImpactRing[];
  let afterimages: Afterimage[];
  let engaged: boolean;
  let time: number, announcement: number, hitPause: number, shake: number, attackBuffer: number, rushBuffer: number, dodgeBuffer: number;
  let queuedDodgeDirection: { x: number; y: number } | null = null;
  let lastTimestamp: number | undefined;
  let randomSeed;
  let landscapeFocus: HTMLElement | null = null;
  let controllerNeedsAudio = false;
  let rushAimAngle: number | undefined;
  let queuedRushAngle: number | undefined;
  const bestScores: Record<string, number> = {};
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Combat owns its random stream so drawing extra sparks cannot affect a hit or a retry.
  function combatRandom() {
    randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0;
    return randomSeed / 0x100000000;
  }

  const randomBetween = (min, max) => min + combatRandom() * (max - min);

  function inArena(point: ArenaPoint) {
    return Math.abs((point.x - view.x) / view.radiusX) ** 3 + Math.abs((point.y - view.y) / view.radiusY) ** 3 <= 1;
  }

  function constrain(actor) {
    const x = (actor.x - view.x) / view.radiusX;
    const y = (actor.y - view.y) / view.radiusY;
    const boundary = Math.cbrt(Math.abs(x) ** 3 + Math.abs(y) ** 3);
    if (boundary > 1) {
      actor.x = view.x + (actor.x - view.x) / boundary;
      actor.y = view.y + (actor.y - view.y) / boundary;
    }
  }

  function makeEnemy({ type, x, y }, index: number, phases?: Phase[], leader?) {
    const { health: baseHealth, speed, attacks, frontalArmor } = enemyTypes[type];
    const health = scaledEnemyHealth(baseHealth, run.difficulty, run.floor);
    const moves = phases?.[0]?.moves ?? attacks;
    return {
      type, x, y, health, maxHealth: health, speed: speed * randomBetween(0.94, 1.06), moves, frontalArmor,
      angle: Math.atan2((player.y - y) / groundY, player.x - x), variant: (index + run.floor) % 3,
      walk: 0, moving: false, windup: 0, strike: 0, stun: 0, flash: 0, vx: 0, vy: 0, dead: 0,
      cooldown: 0.48 + index * 0.24, moveIndex: 0, attackType: moves[0],
      decision: randomBetween(0.16, 0.40), approach: 0, phases, leader,
      phaseIndex: 0, lowestHealth: health, interruptHits: 0, exposed: 0, healUses: 0, retreat: 0,
      slow: 0, slowFactor: 1
    };
  }

  function setMode(mode: GameMode) {
    run.mode = hud.mode = mode;
    hudDirty = true;
  }

  function syncClassHud(heroClass: HeroClass) {
    hud.heroClass = heroClass;
    hud.maxHealth = classMaxHealth(heroClass);
    if (run?.mode === "title") hud.health = hud.maxHealth;
    hud.skills = {
      rush: { label: slotSkillSpec("rush", heroClass).label },
      bell: { label: slotSkillSpec("bell", heroClass).label }
    };
    hudDirty = true;
  }

  function enterFloor(entry: FloorEntry) {
    input.clear();
    cancelInputs();
    const cooldowns = entry.cooldowns ?? { rush: 0, bell: 0 };
    run.entry = { ...entry, score: run.score, cooldowns: { ...cooldowns } };
    randomSeed = entry.seed;
    player = {
      x: 211, y: 158, health: entry.health, cooldowns: { ...cooldowns },
      angle: 0, walkAngle: 0, horizontal: true, walk: 0, moving: false, speed: 0,
      attack: null, dodge: null, previousStep: -1, comboWindow: 0, flash: 0, immune: 0, hurt: null
    };
    setMode("play");
    syncClassHud(run.heroClass);
    run.elapsed = 0;
    engaged = false;
    time = announcement = hitPause = shake = attackBuffer = rushBuffer = dodgeBuffer = 0;
    queuedDodgeDirection = null;
    lastTimestamp = undefined;
    projectiles = [];
    playerProjectiles = [];
    hazards = [];
    rings = [];
    afterimages = [];
    particles = [];
    numbers = [];
    hud.notice = "";
    const floor = floors[run.floor];
    hud.bossFloor = Boolean(floor.phases);
    enemies = floor.spawns.map((spawn, index) => makeEnemy(spawn, index, index === 0 ? floor.phases : undefined));
    boss = floor.phases ? enemies[0] : null;
    updateHud();
    updateCooldowns();
  }

  function reset() {
    run = { floor: 0, score: 0, heroClass: selectedHeroClass, difficulty: selectedDifficulty, elapsed: 0, mode: "title" };
    enterFloor({ health: classMaxHealth(selectedHeroClass), seed: Math.random() * 0x100000000 >>> 0 });
  }

  function updateBossHud() {
    const charge = boss?.windup > 0 && enemyAttacks[boss.attackType].heavy
      ? Math.floor(32 * (1 - boss.windup / boss.windupDuration)) / 32 : null;
    const status = boss?.exposed > 0 ? "Staggered" : charge !== null ? "Break the charge" : "";
    const current = hud.boss;
    if (!boss || boss.health <= 0 || run.mode === "title") {
      if (current) { hud.boss = null; hudDirty = true; }
    } else if (!current || current.health !== boss.health || current.charge !== charge || current.status !== status
      || current.maxHealth !== boss.maxHealth || current.name !== enemyTypes[boss.type].label) {
      hud.boss = { name: enemyTypes[boss.type].label, health: boss.health, maxHealth: boss.maxHealth, charge, status,
        thresholds: boss.phases.slice(1).map(phase => phase.threshold) };
      hudDirty = true;
    }
  }

  function updateHud() {
    hud.health = player.health;
    hud.maxHealth = classMaxHealth(run.heroClass);
    hud.floor = run.floor + 1;
    hud.enemies = enemies.filter(enemy => enemy.health > 0).length;
    hudDirty = true;
    updateBossHud();
  }

  function updateCooldowns() {
    for (const skill of ["rush", "bell"] as const) {
      const total = slotSkillSpec(skill).cooldown;
      const remaining = Math.ceil(player.cooldowns[skill] * 20) / 20;
      if (hud.cooldowns[skill].remaining !== remaining || hud.cooldowns[skill].total !== total) {
        hud.cooldowns = { ...hud.cooldowns, [skill]: { remaining, total } };
        hudDirty = true;
      }
    }
  }

  function updateInputHints(mode?, family?) {
    const activeMode = mode ?? (primaryTouch.matches ? "touch" : "keyboard");
    const familyHints = family === "xbox" ? { attack: "A", rush: "X", bell: "Y" }
      : family === "playstation" ? { attack: "×", rush: "□", bell: "△" } : null;
    const spoken = family === "playstation" ? { spokenAttack: "Cross", spokenRush: "Square", spokenBell: "Triangle" } : null;
    hud.hints = { ...inputHints[activeMode], ...familyHints, ...spoken, keyboard: activeMode === "keyboard" };
    hudDirty = true;
  }

  function announce(message, duration) {
    announcement = duration;
    hud.notice = message;
    hudDirty = true;
  }

  function stopCombat() {
    input.clear();
    attackBuffer = rushBuffer = dodgeBuffer = 0;
    queuedDodgeDirection = null;
    player.moving = false;
    player.attack = null;
    player.dodge = null;
    projectiles = [];
    playerProjectiles = [];
    hazards = [];
    afterimages = [];
    hud.notice = "";
    hudDirty = true;
  }

  function finish(won) {
    setMode(won ? "won" : "lost");
    stopCombat();
    const key = bestScoreKey(run.heroClass, run.difficulty);
    const memKey = `${run.heroClass}:${run.difficulty}`;
    let bestScore = bestScores[memKey] ?? 0;
    let twentyFloorBest = "";
    let fifteenFloorBest = "";
    let legacyBest = "";
    try {
      const stored = Number(storage.getItem(key));
      if (Number.isSafeInteger(stored)) bestScore = Math.max(bestScore, stored);
      if (run.heroClass === "paladin") {
        const v3 = Number(storage.getItem(`briar-stair-tower-v3-best-${run.difficulty}`));
        if (Number.isSafeInteger(v3) && v3 > 0) twentyFloorBest = v3.toLocaleString();
        const v2 = Number(storage.getItem(`briar-stair-tower-v2-best-${run.difficulty}`));
        if (Number.isSafeInteger(v2) && v2 > 0) fifteenFloorBest = v2.toLocaleString();
        const legacy = Number(storage.getItem(legacyScoreKey));
        if (Number.isSafeInteger(legacy) && legacy > 0) legacyBest = legacy.toLocaleString();
      }
    } catch {
      // The current session still keeps its best score.
    }
    const newBest = run.score > bestScore;
    if (newBest) {
      bestScore = run.score;
      try {
        storage.setItem(key, String(bestScore));
      } catch {
        // Keep the best in memory when storage is unavailable.
      }
    }
    bestScores[memKey] = bestScore;
    const classLabel = currentClassSpec().label;
    hud.result = {
      title: won ? "Tower cleared" : `The ${classLabel} fell`,
      copy: `${won ? `${floors.length} floors cleared` : `Defeated on Floor ${run.floor + 1}`}${newBest ? " · New personal best" : ""}`,
      heroClass: classLabel, difficulty: difficulties[run.difficulty].label,
      score: run.score.toLocaleString(), best: bestScore.toLocaleString(),
      twentyFloorBest, fifteenFloorBest, legacyBest,
      retry: `Retry Floor ${run.floor + 1}`, replay: won ? "Play Again" : "Reset to Floor 1"
    };
    updateHud();
    focusScreen();
  }

  function clearFloor() {
    const maxHealth = classMaxHealth(run.heroClass);
    run.score += floorPoints(run.elapsed, floors[run.floor].timeBudget, player.health, maxHealth, run.difficulty);
    arenaAudio.play("wave");
    if (run.floor === floors.length - 1) {
      finish(true);
      return;
    }
    setMode("clear");
    stopCombat();
    const healed = Math.min(clearHeal, maxHealth - player.health);
    player.health += healed;
    hud.clear = { title: `Floor ${run.floor + 1} cleared`, copy: healed ? `+${healed} health` : "Full health" };
    updateHud();
    focusScreen();
  }

  function advanceFloor() {
    if (portrait.matches || run.mode !== "clear") return;
    run.floor++;
    enterFloor({ health: player.health, seed: randomSeed });
    announce(floors[run.floor].name, 1.25);
    focusScreen();
  }

  function retryFloor() {
    if (portrait.matches || run.mode !== "lost" || !run.entry) return;
    run.score = run.entry.score;
    enterFloor(run.entry);
    focusScreen();
  }

  function updateSound() {
    hud.soundEnabled = arenaAudio.enabled;
    hud.audioUnlock = controllerNeedsAudio && arenaAudio.enabled && !arenaAudio.ready;
    hudDirty = true;
    commit();
  }

  function unlockSound() {
    if (!portrait.matches) arenaAudio.unlock().then(updateSound);
  }

  function toggleSound() {
    if (portrait.matches) return;
    arenaAudio.toggle().then(() => {
      updateSound();
      if (arenaAudio.enabled) arenaAudio.play("wave");
    });
    updateSound();
  }

  function spawnSparks(x, y, angle, count, kind) {
    const palettes = {
      hit: ["#fff5ca", "#fbd281", "#e6a14f"],
      heavy: ["#fff9d7", "#e0f4a6", "#a5ca68"],
      crit: ["#fff7be", "#ffd275", "#db9036"],
      hurt: ["#fff0c9", "#f79a65", "#c55242"],
      shade: ["#989a8b", "#686977", "#444152"],
      arcane: ["#ffffff", "#b8f0ff", "#6db6ff"],
      cinder: ["#fff6c2", "#ffb454", "#e86838"],
      frost: ["#ffffff", "#c2f5ff", "#6ed0f5"]
    };
    const colors = palettes[kind] ?? palettes.hit;
    for (let i = 0; i < count; i++) {
      const heading = angle + (Math.random() - 0.5) * 2.3;
      const speed = 24 + Math.random() * 83;
      const life = 0.16 + Math.random() * 0.22;
      particles.push({
        x, y, vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed - 10,
        color: colors[i % colors.length], life, maxLife: life, size: i % 3 === 0 ? 3 : 2
      });
    }
  }

  function spawnDashDust(x: number, y: number, angle: number) {
    const colors = run.heroClass === "wizard"
      ? ["#c8e6ff", "#8eb6d8", "#657fa8"]
      : ["#d8d2b6", "#a9aa92", "#7f8875"];
    for (let i = 0; i < 6; i++) {
      const heading = angle + Math.PI + (Math.random() - 0.5) * 1.4;
      const speed = 16 + Math.random() * 40;
      const life = 0.14 + Math.random() * 0.16;
      particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y - 2 + (Math.random() - 0.5) * 3,
        vx: Math.cos(heading) * speed,
        vy: Math.sin(heading) * speed * groundY - 8 - Math.random() * 12,
        color: colors[i % colors.length], life, maxLife: life, size: i % 2 === 0 ? 3 : 2
      });
    }
  }

  function attackSpec(attack): any {
    if (attack.skill) return skillSpecs[attack.skillId ?? slotSkillId(attack.skill)];
    if (attack.kind === "dash") return currentClassSpec().dashAttack;
    return currentClassSpec().attacks[attack.step];
  }

  function damageNumber(actor, damage, kind) {
    const value = String(damage);
    numbers.push({ x: actor.x, y: actor.y - 26, value, life: 0.70, kind });
  }

  const distanceBetween = (a, b) => Math.hypot(b.x - a.x, (b.y - a.y) / groundY);

  function inCone(actor, target, angle, reach, halfAngle) {
    const x = target.x - actor.x;
    const y = (target.y - actor.y) / groundY;
    const distance = Math.hypot(x, y);
    return distance <= reach && (distance < 8
      || x * Math.cos(angle) + y * Math.sin(angle) >= distance * Math.cos(halfAngle));
  }

  function inMeleeSwing(actor, target, angle, reach, halfAngle) {
    if (inCone(actor, target, angle, reach, halfAngle)) return true;
    const x = target.x - actor.x;
    const y = (target.y - actor.y) / groundY;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const along = x * dx + y * dy;
    const across = Math.abs(y * dx - x * dy);
    return along >= -6 && along <= 22 && across <= 18;
  }

  function inLane(origin, target, angle, reach, halfWidth, back = halfWidth) {
    const x = target.x - origin.x;
    const y = (target.y - origin.y) / groundY;
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const across = y * Math.cos(angle) - x * Math.sin(angle);
    return along >= -back && along <= reach && Math.abs(across) <= halfWidth;
  }

  function frontalArmor(enemy) {
    return enemy.frontalArmor && enemy.exposed === 0 && (enemy.windup > 0 || enemy.cooldown === 0)
      && inCone(enemy, player, enemy.angle, 70, 0.92);
  }

  function frontalArmorForAngle(enemy, incomingAngle: number) {
    return Boolean(enemy.frontalArmor && enemy.exposed === 0 && (enemy.windup > 0 || enemy.cooldown === 0)
      && Math.cos(incomingAngle) * Math.cos(enemy.angle) + Math.sin(incomingAngle) * Math.sin(enemy.angle) <= -Math.cos(0.92));
  }

  function hitEnemy(attack, spec, enemy, angle, armored) {
    const finisher = Boolean(spec.finisher ?? (attack.skill ? attack.skillId !== "cinder" : attack.step >= riseStep));
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const exposure = enemy.exposed > 0 ? bossRules.bonusDamage : 1;
    let phaseDamage = 1;
    // Stagger delays new moves and summons, but cannot delay resistance already earned by lost health.
    for (const phase of enemy.phases ?? []) {
      if (phase.threshold !== undefined && enemy.lowestHealth <= enemy.maxHealth * phase.threshold) {
        phaseDamage = phase.damageTaken ?? 1;
      }
    }
    const base = spec.damage * (armored ? enemy.frontalArmor : 1) * exposure * phaseDamage;
    const { damage, critical } = resolveDamage(base, playerStats, combatRandom());
    enemy.health = Math.max(0, enemy.health - damage);
    enemy.flash = 0.115;
    if (enemy.phases) {
      enemy.lowestHealth = Math.min(enemy.lowestHealth, enemy.health);
      if (enemy.windup > 0 && enemyAttacks[enemy.attackType].heavy) {
        const interruptValue = attack.interruptHits ?? spec.interruptHits ?? (finisher ? bossRules.interruptHits : 1);
        enemy.interruptHits += interruptValue;
        if (enemy.interruptHits >= bossRules.interruptHits && enemy.health > 0) {
          enemy.windup = 0;
          enemy.charge = null;
          enemy.exposed = enemy.stun = bossRules.exposure;
          enemy.cooldown = 0.55;
          arenaAudio.play("impact");
        }
      }
    } else if (!(armored && enemy.windup > 0 && attack.skillId !== "bell" && attack.skillId !== "frost" && enemy.health > 0)) {
      enemy.stun = spec.stagger ?? (attack.step === landStep ? 0.31 : finisher ? 0.26 : 0.21);
      enemy.windup = 0;
      enemy.charge = null;
      enemy.cooldown = Math.max(enemy.cooldown, 0.24);
      if (attack.skillId !== "rush") {
        const spread = attack.ranged ? 0 : finisher ? 0.65 : 0.18;
        enemy.vx = dx * spec.push + (enemy.x - player.x) * spread;
        enemy.vy = dy * spec.push * groundY + (enemy.y - player.y) * spread;
      }
    }
    const style = critical ? "crit" : finisher ? "heavy" : "hit";
    const sparkKind = attack.skillId === "frost" ? "frost"
      : attack.skillId === "cinder" ? "cinder"
      : attack.ranged ? (critical ? "crit" : "arcane") : style;
    const height = attack.step === riseStep && !attack.ranged ? 19 : 12;
    const x = attack.skillId === "rush" ? player.x + dx * skills.rush.shieldOffset : enemy.x - dx * 4;
    const y = attack.skillId === "rush" ? player.y + dy * skills.rush.shieldOffset * groundY : enemy.y - dy * 4;
    spawnSparks(x, y - height, angle, finisher ? 19 : 11, sparkKind);
    damageNumber(enemy, damage, style);
    if (enemy.health > 0) return false;
    enemy.dead = 0.001;
    spawnSparks(enemy.x, enemy.y - 13, angle, 8, "shade");
    return true;
  }

  function finishStrike(attack, spec, defeated) {
    const finisher = Boolean(spec.finisher ?? (attack.skill ? attack.skillId !== "cinder" : attack.step >= riseStep));
    hitPause = spec.pause;
    shake = (!attack.ranged && attack.step === landStep) || attack.skillId === "bell" || attack.skillId === "frost"
      ? 0.16 : finisher ? 0.10 : 0.067;
    if (attack.skillId !== "bell" && attack.skillId !== "frost") arenaAudio.play(spec.impact);
    if (defeated) arenaAudio.play("shadeFall");
    updateHud();
  }

  function strike(attack) {
    const spec = attackSpec(attack);
    const bell = attack.skillId === "bell";
    const frost = attack.skillId === "frost";
    const radial = bell || frost;
    if (radial) {
      rings.push({ x: player.x, y: player.y, radius: spec.reach, age: 0,
        duration: frost ? 0.36 : 0.30, color: frost ? "#9ceeff" : "#e5e8a6", fixedRadius: true });
      arenaAudio.play(spec.impact);
    }
    let hit = false;
    let defeated = false;
    for (const enemy of enemies) {
      if (enemy.health <= 0 || enemy.retreat > 0) continue;
      const inside = radial ? distanceBetween(player, enemy) <= spec.reach
        : inMeleeSwing(player, enemy, attack.angle, spec.range + 4, spec.halfAngle);
      if (!inside) continue;
      const angle = radial ? Math.atan2((enemy.y - player.y) / groundY, enemy.x - player.x) : attack.angle;
      defeated = hitEnemy(attack, spec, enemy, angle, frontalArmor(enemy)) || defeated;
      // Frost Seal slows ordinary enemies only; bosses are slow-immune while taking full damage and stagger progress.
      if (frost && !enemy.phases && enemy.health > 0) {
        enemy.slow = Math.max(enemy.slow, skills.frost.slowDuration);
        enemy.slowFactor = skills.frost.slowFactor;
      }
      hit = true;
    }
    if (hit) finishStrike(attack, spec, defeated);
  }

  function spawnPlayerBolt(attack, spec: any, kind: "bolt" | "dashBolt" | "cinder") {
    const isCinder = kind === "cinder";
    const radius = spec.radius ?? 6;
    playerProjectiles.push({
      x: player.x, y: player.y, originX: player.x, originY: player.y, angle: attack.angle,
      speed: spec.speed ?? 280, left: spec.reach ?? spec.range ?? 170,
      radius, hitRadius: isCinder ? skills.cinder.halfWidth : radius + 6,
      damage: spec.damage, push: spec.push, stagger: spec.stagger,
      pause: spec.pause, impact: spec.impact,
      pierce: Boolean(spec.pierce), interruptHits: spec.interruptHits,
      finisher: Boolean(spec.finisher), kind,
      skill: attack.skill, skillId: attack.skillId, step: attack.step ?? 0,
      hit: new Set()
    });
  }

  function segmentHitDistance(ax: number, ay: number, bx: number, by: number, enemy: ArenaPoint) {
    const dx = bx - ax;
    const dy = (by - ay) / groundY;
    const ex = enemy.x - ax;
    const ey = (enemy.y - ay) / groundY;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? clamp((ex * dx + ey * dy) / lenSq, 0, 1) : 0;
    const dist = Math.hypot(ex - dx * t, ey - dy * t);
    return { dist, t };
  }

  function updatePlayerProjectiles(dt: number) {
    for (const shot of playerProjectiles) {
      const prevX = shot.x;
      const prevY = shot.y;
      const travel = Math.min(shot.left, dt * shot.speed);
      shot.x += Math.cos(shot.angle) * travel;
      shot.y += Math.sin(shot.angle) * travel * groundY;
      shot.left -= travel;

      const hits: { enemy: any; t: number }[] = [];
      const dirX = Math.cos(shot.angle);
      const dirY = Math.sin(shot.angle);
      for (const enemy of enemies) {
        if (enemy.health <= 0 || enemy.retreat > 0 || shot.hit.has(enemy)) continue;
        const alongOrigin = (enemy.x - shot.originX) * dirX + ((enemy.y - shot.originY) / groundY) * dirY;
        if (alongOrigin < -2) continue;
        const { dist, t } = segmentHitDistance(prevX, prevY, shot.x, shot.y, enemy);
        if (dist <= shot.hitRadius) hits.push({ enemy, t });
      }
      if (hits.length > 0) {
        hits.sort((a, b) => a.t - b.t);
        let defeated = false;
        const descriptor = {
          skill: shot.skill, skillId: shot.skillId, step: shot.step,
          kind: shot.kind, ranged: true, interruptHits: shot.interruptHits
        };
        for (const { enemy } of hits) {
          shot.hit.add(enemy);
          defeated = hitEnemy(descriptor, shot, enemy, shot.angle, frontalArmorForAngle(enemy, shot.angle)) || defeated;
          if (!shot.pierce) {
            shot.left = 0;
            break;
          }
        }
        finishStrike(descriptor, shot, defeated);
      }
      if (shot.left > 0 && !inArena(shot)) {
        shot.left = 0;
        spawnSparks(shot.x, shot.y - 10, shot.angle + Math.PI, 4, shot.kind === "cinder" ? "cinder" : "arcane");
      }
    }
    playerProjectiles = playerProjectiles.filter(shot => shot.left > 0);
  }

  function wallTravel(actor, dx, dy, travel) {
    const fits = distance => Math.abs((actor.x + dx * distance - view.x) / view.radiusX) ** 3
      + Math.abs((actor.y + dy * distance - view.y) / view.radiusY) ** 3 <= 1;
    if (fits(travel)) return travel;
    let lo = 0;
    let hi = travel;
    for (let i = 0; i < 10; i++) {
      const middle = (lo + hi) / 2;
      if (fits(middle)) lo = middle;
      else hi = middle;
    }
    return lo;
  }

  function traceRush(angle: number, advance: number, pushing?: Set<any>) {
    const spec = skillSpecs.rush;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const candidates: { enemy: (typeof enemies)[number]; contact: number; clearance: number; armored: boolean }[] = [];
    let travel = wallTravel(player, dx, dy * groundY, advance);
    for (const enemy of enemies) {
      if (enemy.health <= 0 || enemy.retreat > 0) continue;
      const x = enemy.x - player.x;
      const y = (enemy.y - player.y) / groundY;
      const along = x * dx + y * dy;
      const across = y * dx - x * dy;
      const alreadyPushing = Boolean(pushing?.has(enemy));
      if (!alreadyPushing && (along < 0 || Math.abs(across) > spec.halfWidth)) continue;
      const contact = Math.max(0, along - spec.shieldOffset);
      if (contact > travel) continue;
      const armored = frontalArmor(enemy);
      const clearance = armored && enemy.windup > 0 ? 0 : Math.max(0, spec.shieldOffset - along);
      candidates.push({ enemy, contact, clearance, armored });
      if (armored && enemy.windup > 0) {
        travel = Math.min(travel, contact);
      } else {
        const enemySpace = wallTravel(enemy, dx, dy * groundY, travel - contact + clearance);
        travel = Math.min(travel, contact + Math.max(0, enemySpace - clearance));
      }
    }
    return { travel, dx, dy, candidates };
  }

  function moveRush(attack, advance: number) {
    if (advance <= 0 || attack.stopped) return;
    const { travel, dx, dy, candidates } = traceRush(attack.angle, advance, attack.pushing);
    const spec = skillSpecs.rush;
    attack.stopped = travel < advance - 0.02;
    let hit = false;
    let defeated = false;
    for (const { enemy, contact, clearance, armored } of candidates) {
      if (contact > travel) continue;
      const alreadyHit = attack.hit.has(enemy);
      const desiredPush = travel - contact + clearance;
      if (!alreadyHit) {
        attack.hit.add(enemy);
        hit = true;
        attack.impact = true;
        const x = player.x;
        const y = player.y;
        player.x += dx * contact;
        player.y += dy * contact * groundY;
        defeated = hitEnemy(attack, spec, enemy, attack.angle, armored) || defeated;
        player.x = x;
        player.y = y;
      }
      if (!(armored && enemy.windup > 0) && enemy.health > 0) {
        const push = Math.min(wallTravel(enemy, dx, dy * groundY, desiredPush), desiredPush);
        attack.pushing.add(enemy);
        enemy.vx = enemy.vy = 0;
        enemy.x += dx * push;
        enemy.y += dy * push * groundY;
      }
    }
    player.x += dx * travel;
    player.y += dy * travel * groundY;
    if (hit) finishStrike(attack, spec, defeated);
  }

  function attackPose(step: number, angle: number) {
    const spec: AttackSpec = currentClassSpec().attacks[step];
    return { step, angle, elapsed: 0, phase: 0, contact: spec.contact, ranged: Boolean(spec.ranged) };
  }

  function angleDelta(a: number, b: number) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function chooseAttackAngle(step: number) {
    const spec = currentClassSpec().attacks[step];
    const baseAngle = player.angle;
    const maxRange = spec.ranged ? spec.range : spec.range + 4 + spec.advance;
    const arc = spec.ranged ? 0.55 : 0.82;
    let bestAngle = baseAngle;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      if (enemy.health <= 0 || enemy.retreat > 0) continue;
      const x = enemy.x - player.x;
      const y = (enemy.y - player.y) / groundY;
      const distance = Math.hypot(x, y);
      if (distance === 0 || distance > maxRange) continue;
      const targetAngle = Math.atan2(y, x);
      const diff = Math.abs(angleDelta(targetAngle, baseAngle));
      const inForwardArc = diff <= arc;
      const inCloseContact = distance <= 20 && diff <= Math.PI / 2 && player.speed === 0;
      if ((inForwardArc || inCloseContact) && distance < bestDistance) {
        bestDistance = distance;
        bestAngle = targetAngle;
      }
    }
    return bestAngle;
  }

  function startAttack() {
    const classAttacks = currentClassSpec().attacks;
    const followupIdx = classAttacks.findIndex(attack => attack.followupStep !== undefined);
    const lastStartStep = followupIdx >= 0 ? followupIdx : classAttacks.length - 1;
    const attackStep = player.comboWindow > 0 && player.previousStep >= 0 && player.previousStep < lastStartStep
      ? player.previousStep + 1 : 0;
    const angle = chooseAttackAngle(attackStep);
    player.attack = attackPose(attackStep, angle);
    player.comboWindow = 0;
    attackBuffer = 0;
  }

  function startDashAttack(angle: number) {
    const spec = currentClassSpec().dashAttack;
    player.angle = angle;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    if (Math.abs(Math.abs(dx) - Math.abs(dy)) > 0.12) player.horizontal = Math.abs(dx) > Math.abs(dy);
    player.attack = {
      kind: "dash", step: 0, angle, elapsed: 0, phase: 0,
      contact: spec.contact, ranged: Boolean(spec.ranged)
    };
    player.comboWindow = attackBuffer = 0;
  }

  function startSkill(skill: Skill, angle = player.angle) {
    const skillId = slotSkillId(skill);
    const spec = skillSpecs[skillId];
    player.attack = { skill, skillId, step: spec.step, angle, elapsed: 0, phase: 0, contact: spec.contact,
      origin: { x: player.x, y: player.y } };
    clearRush();
    if (skillId === "rush") {
      player.attack.hit = new Set();
      player.attack.pushing = new Set();
    } else if (skillId === "cinder") {
      player.attack.shotsFired = 0;
    }
    player.cooldowns[skill] = spec.cooldown;
    player.previousStep = -1;
    player.comboWindow = attackBuffer = 0;
  }

  function startDodge(actions: InputActions) {
    const dir = queuedDodgeDirection ?? actions.dodgeDirection
      ?? (actions.x || actions.y ? { x: actions.x, y: actions.y } : null);
    const angle = dir ? Math.atan2(dir.y, dir.x) : player.angle;
    dodgeBuffer = 0;
    queuedDodgeDirection = null;
    if (wallTravel(player, Math.cos(angle), Math.sin(angle) * groundY, skills.dodge.distance) <= 0.02) {
      return false;
    }
    clearRush();
    player.attack = null;
    player.previousStep = -1;
    player.comboWindow = 0;
    attackBuffer = 0;
    player.angle = angle;
    if (dir && Math.abs(Math.abs(dir.x) - Math.abs(dir.y)) > 0.12) {
      player.horizontal = Math.abs(dir.x) > Math.abs(dir.y);
    }
    player.walkAngle = angle;
    player.dodge = {
      angle, elapsed: 0, phase: 0, moved: false, done: false,
      dashAttack: actions.attackPressed, nextGhost: 0
    };
    arenaAudio.play("dodge");
    if (!reducedMotion.matches) spawnDashDust(player.x, player.y, angle);
    return true;
  }

  function updatePlayer(dt: number, actions: InputActions) {
    const moveSpeed = currentClassSpec().speed;
    const { x: dx, y: dy } = actions;
    player.speed = Math.hypot(dx, dy);
    player.moving = false;
    player.flash = Math.max(0, player.flash - dt);
    player.immune = Math.max(0, player.immune - dt);
    player.comboWindow = Math.max(0, player.comboWindow - dt);
    player.cooldowns.rush = Math.max(0, player.cooldowns.rush - dt);
    player.cooldowns.bell = Math.max(0, player.cooldowns.bell - dt);

    if (player.hurt) {
      const { angle, phase } = player.hurt;
      player.hurt.phase = Math.min(1, phase + dt / hurtDuration);
      const slide = 10 * ((1 - phase) ** 3 - (1 - player.hurt.phase) ** 3);
      player.x += Math.cos(angle) * slide;
      player.y += Math.sin(angle) * slide * groundY;
      constrain(player);
      if (player.hurt.phase === 1) {
        player.hurt = null;
        if (player.health === 0) finish(false);
      }
      dodgeBuffer = Math.max(0, dodgeBuffer - dt);
      if (dodgeBuffer === 0) queuedDodgeDirection = null;
      return;
    }

    if (!player.attack && !player.dodge && player.speed > 0) {
      player.angle = Math.atan2(dy, dx);
      const difference = player.angle - player.walkAngle;
      const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
      if (Math.abs(turn) > Math.PI / 8 + 0.06) player.walkAngle = Math.round(player.angle / (Math.PI / 4)) * Math.PI / 4;
      if (Math.abs(Math.abs(dx) - Math.abs(dy)) > player.speed * 0.12) player.horizontal = Math.abs(dx) > Math.abs(dy);
    }
    if (!player.dodge && player.attack && !player.attack.skill && dodgeBuffer > 0) {
      startDodge(actions);
    }
    if (!player.attack && !player.dodge) {
      if (rushBuffer > 0 && player.cooldowns.rush === 0) startSkill("rush", queuedRushAngle);
      else if (actions.bellPressed && player.cooldowns.bell === 0) startSkill("bell");
      else if (dodgeBuffer > 0 && startDodge(actions)) {}
      else if (rushAimAngle === undefined && (attackBuffer > 0 || actions.attackHeld)) startAttack();
    }

    const x = player.x;
    const y = player.y;
    const attack = player.attack;
    const dodge = player.dodge;
    if (dodge) {
      if (actions.attackPressed) {
        dodge.dashAttack = true;
        attackBuffer = 0;
      }
      const spec = skills.dodge;
      const prevPhase = dodge.elapsed / spec.duration;
      const movingTime = Math.min(dt, spec.duration - dodge.elapsed);
      dodge.elapsed += movingTime;
      dodge.phase = dodge.elapsed / spec.duration;
      const sx = Math.cos(dodge.angle);
      const sy = Math.sin(dodge.angle) * groundY;
      const stepDistance = spec.distance * (dodgeCurve(dodge.phase) - dodgeCurve(prevPhase));
      const distance = wallTravel(player, sx, sy, stepDistance);
      if (distance > 0.02) {
        while (!reducedMotion.matches && dodge.nextGhost < dodgeGhostPhases.length
          && dodge.phase >= dodgeGhostPhases[dodge.nextGhost]) {
          afterimages.push({ heroClass: run.heroClass, x, y, angle: dodge.angle, phase: dodge.phase, life: 0.16, maxLife: 0.16 });
          dodge.nextGhost++;
        }
      }
      player.x += sx * distance;
      player.y += sy * distance;
      dodge.moved = distance > 0.02;
      dodge.done = dodge.elapsed >= spec.duration || (movingTime > 0 && !dodge.moved);
    } else if (attack) {
      const spec = attackSpec(attack);
      const previousPhase = attack.phase;
      attack.elapsed += dt;
      attack.phase = Math.min(1, attack.elapsed / spec.duration);
      const isRush = attack.skillId === "rush";
      const isCinder = attack.skillId === "cinder";
      // Advance only on the swing. Recovery hands steering back before the next windup.
      const travelPhase = isRush ? spec.contact - 0.12 : 0.37;
      const advance = spec.advance * (clamp((attack.phase - 0.12) / travelPhase, 0, 1)
        - clamp((previousPhase - 0.12) / travelPhase, 0, 1));
      const steer = !attack.skill && spec.followupStep === undefined && attack.phase > 0.67 ? 0.65 * dt * moveSpeed : 0;
      if (isRush) {
        moveRush(attack, advance);
        if (attack.phase > spec.contact) attack.pushing.clear();
      } else {
        player.x += Math.cos(attack.angle) * advance + dx * steer;
        player.y += (Math.sin(attack.angle) * advance + dy * steer) * groundY;
        constrain(player);
      }
      if (isCinder) {
        while (attack.shotsFired < skills.cinder.shots.length && attack.elapsed >= skills.cinder.shots[attack.shotsFired]) {
          spawnPlayerBolt(attack, spec, "cinder");
          arenaAudio.play("cinder");
          attack.shotsFired++;
        }
      } else {
        if (previousPhase < spec.wind && attack.phase >= spec.wind) arenaAudio.play(spec.sound);
        if (!isRush && previousPhase < spec.contact && attack.phase >= spec.contact) {
          if (spec.ranged) spawnPlayerBolt(attack, spec, attack.kind === "dash" ? "dashBolt" : "bolt");
          else strike(attack);
        }
      }
      if (attack.phase >= 1 && !isRush) {
        if (spec.followupStep !== undefined) {
          // The rising strike commits to the landing in the same direction.
          player.attack = attackPose(spec.followupStep, attack.angle);
        } else if (attack.kind === "dash") {
          player.previousStep = 0;
          player.comboWindow = 0.31;
          player.attack = null;
        } else if (attack.skill) {
          player.attack = null;
        } else {
          player.previousStep = attack.step;
          player.comboWindow = 0.31;
          player.attack = null;
        }
      }
    } else if (player.speed > 0) {
      player.x += dx * moveSpeed * dt;
      player.y += dy * moveSpeed * groundY * dt;
      constrain(player);
    }
    const travelled = Math.hypot(player.x - x, (player.y - y) / groundY);
    player.moving = !attack && !dodge && travelled > 0.02;
    if (player.moving) player.walk = (player.walk + travelled) % (Math.PI * 2 / 0.32);
    attackBuffer = Math.max(0, attackBuffer - dt);
    rushBuffer = Math.max(0, rushBuffer - dt);
    dodgeBuffer = Math.max(0, dodgeBuffer - dt);
    if (dodgeBuffer === 0) queuedDodgeDirection = null;
  }

  function damagePlayer(damage, angle) {
    if (player.health === 0 || player.immune > 0 || player.attack?.skillId === "rush" || player.dodge?.moved) return false;
    damage = Math.max(1, Math.round(damage * difficulties[run.difficulty].damage));
    player.health = Math.max(0, player.health - damage);
    player.immune = 0.60;
    player.flash = 0.15;
    player.hurt = { angle, phase: 0 };
    player.attack = null;
    player.dodge = null;
    player.comboWindow = 0;
    dodgeBuffer = 0;
    queuedDodgeDirection = null;
    clearRush();
    damageNumber(player, damage, "hurt");
    spawnSparks(player.x, player.y - 15, angle, 9, "hurt");
    shake = 0.11;
    arenaAudio.play("hurt");
    updateHud();
    return true;
  }

  function releaseEnemyAttack(enemy, spec) {
    enemy.cooldown = (spec.recovery + randomBetween(0.10, 0.30)) * difficulties[run.difficulty].timing;
    enemy.strike = enemyStrikeDuration;
    enemy.moveIndex = (enemy.moveIndex + 1) % enemy.moves.length;
    arenaAudio.play(spec.sound);

    switch (spec.kind ?? enemy.attackType) {
      case "mend": {
        enemy.healUses++;
        const ally = enemy.target;
        if (ally.health <= 0 || ally.retreat > 0) break;
        const restored = Math.min(ally.maxHealth - ally.health, spec.heal);
        if (restored > 0) {
          ally.health += restored;
          damageNumber(ally, "+" + restored, "heal");
          rings.push({ x: ally.x, y: ally.y, radius: 20, age: 0, duration: 0.35, color: "#b9eda5" });
        }
        break;
      }
      case "spit": {
        const isAshen = enemy.attackType === "ashenVolley" || enemy.attackType === "ashenFan";
        const isSentinel = enemy.attackType === "sentinelVolley" || enemy.attackType === "sentinelFan";
        const ringColor = isAshen ? "#f09854" : isSentinel ? "#88e0d6" : "#bbdd7a";
        const coreColor = isAshen ? "#ffe2a8" : isSentinel ? "#d9fff8" : "#c9e593";
        for (const [index, offset] of (spec.spread ?? [0]).entries()) {
          projectiles.push({ x: enemy.x, y: enemy.y, angle: enemy.angle + offset, delay: index * (spec.shotDelay ?? 0),
            left: spec.reach, damage: spec.damage, speed: spec.projectileSpeed ?? 149, owner: enemy, ringColor, coreColor });
        }
        break;
      }
      case "heavyLane":
        if (inLane(enemy, player, enemy.angle, spec.reach, spec.lane, 0)) damagePlayer(spec.damage, enemy.angle);
        rings.push({ x: enemy.x, y: enemy.y, angle: enemy.angle, lane: spec.lane,
          radius: spec.reach, age: 0, duration: 0.24, color: "#ffca96" });
        enemy.charge = { left: spec.reach, spec, hit: true };
        break;
      case "charge":
        enemy.charge = { left: spec.reach, spec, hit: false };
        break;
      case "hazard": {
        const color = enemy.attackType === "ashHex" ? "#eb8f56" : "#cfde6b";
        hazards.push({ ...enemy.target, radius: spec.radius, damage: spec.damage, lifetime: spec.lifetime, owner: enemy, color });
        break;
      }
      case "hex": {
        const target = enemy.target;
        const color = enemy.attackType === "ashenNova" ? "#ff9b5c" : "#ed9ee9";
        rings.push({ ...target, radius: spec.radius, age: 0, duration: 0.35, color });
        if (distanceBetween(target, player) <= spec.radius) {
          damagePlayer(spec.damage, Math.atan2((player.y - target.y) / groundY, player.x - target.x));
        }
        break;
      }
      default:
        enemy.vx = Math.cos(enemy.angle) * spec.leap;
        enemy.vy = Math.sin(enemy.angle) * spec.leap * groundY;
        if (inCone(enemy, player, enemy.angle, spec.reach, spec.halfAngle)) damagePlayer(spec.damage, enemy.angle);
    }
  }

  function stepCharge(enemy, dt) {
    const charge = enemy.charge;
    const dx = Math.cos(enemy.angle);
    const dy = Math.sin(enemy.angle) * groundY;
    const travel = Math.min(charge.left, dt * charge.spec.speed);
    const advance = charge.hit && charge.spec.kind === "heavyLane" ? wallTravel(enemy, dx, dy, travel) : travel;
    const x = enemy.x;
    const y = enemy.y;
    enemy.x += dx * advance;
    enemy.y += dy * advance;
    constrain(enemy);
    const moved = distanceBetween({ x, y }, enemy);
    if (!charge.hit && distanceBetween(enemy, player) < 17) {
      charge.hit = damagePlayer(charge.spec.damage, enemy.angle);
    }
    charge.left -= travel;
    enemy.strike = enemyStrikeDuration;
    if (charge.left <= 0 || moved < travel * 0.25) enemy.charge = null;
  }

  function updateProjectiles(dt) {
    for (const shot of projectiles) {
      if (shot.delay > 0) {
        shot.delay -= dt;
        continue;
      }
      const travel = Math.min(shot.left, dt * shot.speed);
      shot.x += Math.cos(shot.angle) * travel;
      shot.y += Math.sin(shot.angle) * travel * groundY;
      shot.left -= travel;
      if (distanceBetween(shot, player) < 8) {
        damagePlayer(shot.damage, shot.angle);
        shot.left = 0;
      }
    }
    projectiles = projectiles.filter(shot => shot.left > 0);
    for (const hazard of hazards) {
      hazard.lifetime -= dt;
      if (!hazard.hit && distanceBetween(hazard, player) <= hazard.radius) {
        hazard.hit = damagePlayer(hazard.damage, Math.atan2(player.y - hazard.y, player.x - hazard.x));
      }
    }
    hazards = hazards.filter(hazard => hazard.lifetime > 0);
  }

  function advanceBossPhase(enemy) {
    const next = enemy.phases[enemy.phaseIndex + 1];
    if (!next || enemy.lowestHealth > enemy.maxHealth * next.threshold || enemy.exposed > 0) return;
    enemy.phaseIndex++;
    enemy.moves = next.moves;
    enemy.moveIndex = 0;
    enemy.windup = 0;
    enemy.charge = null;
    enemy.cooldown = bossRules.transition;
    enemy.transition = bossRules.transition;
    for (const spawn of next.summons ?? []) enemies.push(makeEnemy(spawn, enemies.length, undefined, enemy));
    if (enemy.phaseIndex < enemy.phases.length - 1) announce("The boss changes tactics", 0.85);
    updateHud();
  }

  function healTarget(enemy) {
    if (enemy.healUses >= enemyAttacks.mend.uses) return null;
    const wounded = ally => ally !== enemy && ally.health > 0 && ally.health < ally.maxHealth && !ally.retreat;
    if (enemy.leader) return wounded(enemy.leader) ? enemy.leader : null;
    return enemies.find(wounded);
  }

  function updateEnemy(enemy, dt) {
    enemy.moving = false;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.strike = Math.max(0, enemy.strike - dt);
    enemy.slow = Math.max(0, enemy.slow - dt);
    const slowMult = enemy.slow > 0 ? enemy.slowFactor : 1;
    if (enemy.retreat > 0) {
      enemy.retreat = Math.max(0, enemy.retreat - dt);
      enemy.x += Math.cos(enemy.angle) * 96 * dt;
      enemy.y += Math.sin(enemy.angle) * 96 * dt * groundY;
      enemy.moving = true;
      enemy.walk += dt * 30;
      if (enemy.retreat === 0) {
        enemy.health = 0;
        enemy.dead = 1;
        updateHud();
      }
      return;
    }
    if (player.attack?.pushing?.has(enemy) && enemy.health > 0) {
      enemy.stun = Math.max(0.11, enemy.stun);
      return;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.vx *= Math.exp(-12 * dt);
    enemy.vy *= Math.exp(-12 * dt);
    constrain(enemy);

    if (enemy.dead) {
      enemy.dead = Math.min(1, enemy.dead + dt / 0.48);
      return;
    }
    if (!engaged || player.health === 0) return;
    if (enemy.phases) {
      enemy.exposed = Math.max(0, enemy.exposed - dt);
      advanceBossPhase(enemy);
      if (enemy.transition > 0) {
        enemy.transition = Math.max(0, enemy.transition - dt);
        return;
      }
    }
    if (enemy.charge) {
      stepCharge(enemy, dt * slowMult);
      return;
    }
    if (enemy.stun > 0) {
      enemy.stun -= dt;
      return;
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    if (enemy.windup > 0) {
      enemy.windup = Math.max(0, enemy.windup - dt * slowMult);
      if (enemy.windup === 0) releaseEnemyAttack(enemy, enemyAttacks[enemy.attackType]);
      return;
    }

    if (enemy.strike > 0) return;

    let nextAttack = enemy.moves[enemy.moveIndex];
    const ally = nextAttack === "mend" ? healTarget(enemy) : null;
    if (nextAttack === "mend" && !ally) nextAttack = "bite";
    const spec = enemyAttacks[nextAttack];
    const target = ally ?? player;
    const dx = target.x - enemy.x;
    const dy = (target.y - enemy.y) / groundY;
    const distance = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    if (distance <= spec.setup && enemy.cooldown === 0) {
      enemy.angle = targetAngle;
      enemy.attackType = nextAttack;
      if (ally) enemy.target = ally;
      else if (spec.radius) {
        const center = spec.target === "self" ? enemy : player;
        enemy.target = { x: center.x, y: center.y };
      }
      enemy.interruptHits = 0;
      enemy.windupDuration = enemy.windup = spec.windup * difficulties[run.difficulty].timing;
      arenaAudio.play(spec.tell);
      return;
    }

    enemy.decision -= dt;
    if (enemy.decision <= 0) {
      // Pick a fresh approach instead of sending every shade straight at the player.
      const approachIndex = enemy.type === "runner" ? Math.floor(randomBetween(2, approaches.length))
        : Math.floor(randomBetween(0, approaches.length));
      enemy.approach = approaches[approachIndex];
      enemy.decision = randomBetween(0.23, 0.64);
    }
    const approach = distance > 110 ? enemy.approach * 0.45 : enemy.approach;
    const range = spec.keepAway ? spec.keepAway + 25 : spec.setup + 3;
    const circling = distance < range && enemy.cooldown > 0;
    const strideAngle = targetAngle + (circling ? Math.sign(enemy.approach || 1) * 1.75 : approach);
    const walk = enemy.speed * slowMult * (circling ? 0.55 : 1) * dt;
    const retreat = spec.keepAway && distance < spec.keepAway;
    const heading = retreat ? targetAngle + Math.PI : strideAngle;
    enemy.angle = targetAngle;
    enemy.x += Math.cos(heading) * walk;
    enemy.y += Math.sin(heading) * walk * groundY;
    constrain(enemy);
    enemy.moving = walk > 0.02;
    enemy.walk = (enemy.walk + walk) % (Math.PI * 2 / 0.39);
  }

  function separate() {
    const pushed = player.attack?.pushing;
    const actors = [player, ...enemies.filter(enemy => enemy.health > 0 && !enemy.retreat && !pushed?.has(enemy))];
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      for (let j = i + 1; j < actors.length; j++) {
        const b = actors[j];
        const dx = b.x - a.x;
        const dy = (b.y - a.y) / groundY;
        const distance = Math.hypot(dx, dy);
        const radius = i === 0 ? 14 : 17;
        if (distance >= radius) continue;
        const push = radius - distance;
        const x = distance ? dx / distance : 1;
        const y = distance ? dy / distance * groundY : 0;
        // Give the player any separation the arena wall prevents the foe from taking.
        const forward = i === 0 ? wallTravel(b, x, y, push * 0.88) : push / 2;
        a.x -= x * (push - forward);
        a.y -= y * (push - forward);
        b.x += x * forward;
        b.y += y * forward;
        constrain(a);
        constrain(b);
      }
    }
  }

  function clearRush() {
    rushAimAngle = undefined;
    rushBuffer = 0;
    queuedRushAngle = undefined;
  }

  function cancelInputs() {
    clearRush();
    attackBuffer = 0;
    dodgeBuffer = 0;
    queuedDodgeDirection = null;
  }

  function update(dt: number, actions: InputActions) {
    time += dt;
    if (run.mode === "play" && actions.attackPressed) attackBuffer = 0.22;
    if (run.mode === "play" && !player.dodge && actions.dodgePressed) {
      dodgeBuffer = skills.dodge.buffer;
      queuedDodgeDirection = actions.dodgeDirection
        ?? (actions.x || actions.y ? { x: actions.x, y: actions.y } : null);
    }
    if (actions.rushCanceled) clearRush();
    if (run.mode === "play" && !player.hurt && !player.dodge && !player.attack?.skill) {
      // A cancellation and the next press can both arrive between frames. Cancel the old aim first.
      if (actions.rushPressed && player.cooldowns.rush === 0) rushAimAngle = player.angle;
      if (rushAimAngle !== undefined) {
        const touchAim = actions.rushAim;
        if (touchAim) rushAimAngle = Math.atan2(touchAim.y / groundY, touchAim.x);
        else rushAimAngle = !player.attack && hitPause <= 0 && (actions.x || actions.y)
          ? Math.atan2(actions.y, actions.x) : player.angle;
        if (actions.rushReleased) {
          queuedRushAngle = rushAimAngle;
          rushAimAngle = undefined;
          const rushSpec = slotSkillSpec("rush");
          rushBuffer = ("buffer" in rushSpec ? rushSpec.buffer : skills.rush.buffer) ?? skills.rush.buffer;
        }
      }
    }
    if (hitPause > 0) {
      hitPause -= dt;
      return;
    }
    shake = Math.max(0, shake - dt);
    if (announcement > 0) {
      announcement -= dt;
      if (announcement <= 0) { hud.notice = ""; hudDirty = true; }
    }

    if (run.mode === "play") {
      updatePlayer(dt, actions);
      if (run.mode === "play" && dt > 0) {
        updatePlayerProjectiles(dt);
        if (boss?.health === 0 && player.health > 0) {
          for (const enemy of enemies) {
            if (enemy.leader !== boss || enemy.health <= 0 || enemy.retreat) continue;
            enemy.retreat = bossRules.retreat;
            enemy.windup = 0;
            enemy.charge = null;
            enemy.angle = Math.atan2((enemy.y - view.y) / groundY, enemy.x - view.x);
          }
          projectiles = projectiles.filter(shot => shot.owner !== boss && shot.owner?.leader !== boss);
          hazards = hazards.filter(hazard => hazard.owner !== boss && hazard.owner?.leader !== boss);
        }
        for (const enemy of enemies) updateEnemy(enemy, dt);
        updateProjectiles(dt);
        // The final Shield Rush update is protected until enemy attacks and projectiles resolve.
        if (player.attack?.skillId === "rush" && player.attack.phase === 1) player.attack = null;
        if (player.dodge?.done) {
          const queued = player.dodge.dashAttack ? player.dodge.angle : null;
          player.dodge = null;
          if (queued !== null && player.health > 0 && !player.hurt) startDashAttack(queued);
        }
        separate();
        if (player.health > 0 && !player.attack && enemies.every(enemy => enemy.health === 0)) clearFloor();
      }
      updateCooldowns();
      updateBossHud();
    } else {
      for (const enemy of enemies) if (enemy.dead) enemy.dead = Math.min(1, enemy.dead + dt / 0.48);
    }

    for (const ring of rings) ring.age += dt;
    rings = rings.filter(ring => ring.age < ring.duration);
    for (const ghost of afterimages) ghost.life -= dt;
    afterimages = afterimages.filter(ghost => ghost.life > 0);
    for (const particle of particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 74 * dt;
    }
    for (const number of numbers) {
      number.life -= dt;
      number.y -= dt * 24;
    }
    particles = particles.filter(particle => particle.life > 0);
    numbers = numbers.filter(number => number.life > 0);
  }

  function drawWarning(enemy) {
    if (!enemy.windup || enemy.health <= 0 || run.mode !== "play") return;
    const spec = enemyAttacks[enemy.attackType];
    const progress = 1 - enemy.windup / enemy.windupDuration;
    if (enemy.attackType === "mend") {
      const ally = enemy.target;
      if (ally.health <= 0 || ally.retreat) return;
      ctx.save();
      ctx.strokeStyle = "#c6ffa7";
      ctx.globalAlpha = 0.45 + progress * 0.55;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y - 17);
      ctx.lineTo(ally.x, ally.y - 17);
      ctx.stroke();
      ctx.restore();
      drawRing(ally.x, ally.y, 13 + progress * 7, "#c6ffa7", 0.8);
      return;
    }
    const origin = spec.radius ? enemy.target : enemy;
    ctx.save();
    ctx.translate(Math.round(origin.x), Math.round(origin.y));
    ctx.scale(1, groundY);
    ctx.beginPath();
    if (spec.radius) ctx.arc(0, 0, spec.radius, 0, Math.PI * 2);
    else if (spec.lane) {
      for (const offset of spec.spread ?? [0]) {
        ctx.save();
        ctx.rotate(enemy.angle + offset);
        ctx.rect(0, -spec.lane, spec.reach, spec.lane * 2);
        ctx.restore();
      }
    } else {
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, spec.reach, enemy.angle - spec.halfAngle, enemy.angle + spec.halfAngle);
      ctx.closePath();
    }
    ctx.fillStyle = "rgba(238, 124, 63, " + (0.11 + progress * 0.27) + ")";
    ctx.strokeStyle = spec.heavy ? "#fff1b2" : "rgba(252, 170, 96, " + (0.43 + progress * 0.46) + ")";
    ctx.lineWidth = spec.heavy ? 2 : 1;
    if (spec.heavy) ctx.setLineDash([6, 3]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRing(x, y, radius, color, opacity, fill = false) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * groundY, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    if (fill) {
      ctx.globalAlpha *= 0.2;
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRushPreview(angle: number) {
    const isCinder = slotSkillId("rush") === "cinder";
    const halfWidth = isCinder ? skills.cinder.halfWidth : skillSpecs.rush.halfWidth;
    const length = isCinder
      ? wallTravel(player, Math.cos(angle), Math.sin(angle) * groundY, skills.cinder.reach)
      : traceRush(angle, skillSpecs.rush.advance).travel + skillSpecs.rush.shieldOffset;
    ctx.save();
    ctx.beginPath();
    for (let side = 0; side < 48; side++) {
      const a = side * Math.PI / 24;
      const point = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 3);
      ctx.lineTo(view.x + view.radiusX * point(Math.cos(a)), view.y + view.radiusY * point(Math.sin(a)));
    }
    ctx.closePath();
    ctx.clip();
    ctx.translate(player.x, player.y);
    ctx.scale(1, groundY);
    ctx.rotate(angle);
    ctx.fillStyle = isCinder ? "#ffad623d" : "#d9e5a642";
    ctx.strokeStyle = isCinder ? "#ffd8a6" : "#edf3bd";
    ctx.lineWidth = 1.2;
    ctx.fillRect(0, -halfWidth, length, 2 * halfWidth);
    ctx.strokeRect(0, -halfWidth, length, 2 * halfWidth);
    ctx.restore();
  }

  function drawRushShield(attack) {
    const spec = skillSpecs.rush;
    const contact = spec.contact;
    const phase = attack.phase;
    const alpha = phase < 0.12 ? phase / 0.12 : phase <= contact ? 1 : 1 - (phase - contact) / (1 - contact);
    if (alpha <= 0.01) return;
    const { angle } = attack;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const halfWidth = spec.halfWidth;
    const offset = spec.shieldOffset;
    const impact = attack.impact ? 0.25 : 0;

    // Ground-plane contact arc matching exact push width (-halfWidth..+halfWidth) at shieldOffset.
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(1, groundY);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha * (0.48 + impact);
    ctx.beginPath();
    ctx.moveTo(offset - 3, -halfWidth);
    ctx.quadraticCurveTo(offset + 4, 0, offset - 3, halfWidth);
    ctx.lineTo(offset + 1, halfWidth);
    ctx.quadraticCurveTo(offset + 8, 0, offset + 1, -halfWidth);
    ctx.closePath();
    ctx.fillStyle = attack.impact ? "#fff4be" : "#e7e89b";
    ctx.fill();
    ctx.strokeStyle = "#fff9dc";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(offset, -halfWidth);
    ctx.quadraticCurveTo(offset + 6, 0, offset, halfWidth);
    ctx.stroke();
    ctx.restore();

    // Upright curved energy shield wall centered ahead of the Paladin.
    const cx = player.x + dx * offset;
    const cy = player.y + dy * offset * groundY;
    const perpX = -dy;
    const perpY = dx * groundY;
    const lx = cx - perpX * halfWidth;
    const ly = cy - perpY * halfWidth;
    const rx = cx + perpX * halfWidth;
    const ry = cy + perpY * halfWidth;
    const bulgeX = dx * 5;
    const bulgeY = dy * 5 * groundY;
    const height = 24;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 2);
    ctx.quadraticCurveTo(cx + bulgeX, cy + bulgeY - 2, rx, ry - 2);
    ctx.lineTo(rx, ry - height);
    ctx.quadraticCurveTo(cx + bulgeX, cy + bulgeY - height - 3, lx, ly - height);
    ctx.closePath();
    ctx.fillStyle = attack.impact ? "rgba(255, 244, 186, 0.42)" : "rgba(182, 226, 152, 0.30)";
    ctx.fill();
    ctx.strokeStyle = attack.impact ? "#ffffff" : "#fff3bd";
    ctx.lineWidth = attack.impact ? 1.8 : 1.3;
    ctx.stroke();

    // Bright upper energy rim and central chevron crest.
    ctx.beginPath();
    ctx.moveTo(lx, ly - height + 3);
    ctx.quadraticCurveTo(cx + bulgeX, cy + bulgeY - height, rx, ry - height + 3);
    ctx.strokeStyle = "rgba(255, 251, 224, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + bulgeX * 0.6, cy + bulgeY * 0.6 - 5);
    ctx.lineTo(cx + bulgeX * 0.9, cy + bulgeY * 0.9 - height * 0.58);
    ctx.lineTo(cx + bulgeX * 0.6, cy + bulgeY * 0.6 - height + 1);
    ctx.strokeStyle = "rgba(255, 248, 214, 0.85)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawSkillEffects() {
    if (rushAimAngle !== undefined && !player.attack && !player.dodge) drawRushPreview(rushAimAngle);
    const attack = player.attack;
    if (attack?.skillId === "bell" && attack.phase < attack.contact) {
      drawRing(player.x, player.y, skills.bell.reach, "#e5e8a6", 0.25 + attack.phase * 0.7, true);
    } else if (attack?.skillId === "frost" && attack.phase < attack.contact) {
      drawRing(player.x, player.y, skills.frost.reach, "#94e4ff", 0.25 + attack.phase * 0.7, true);
    } else if (attack?.skillId === "rush" && attack.phase >= 0.12 && attack.phase < attack.contact) {
      const dx = Math.cos(attack.angle);
      const dy = Math.sin(attack.angle) * groundY;
      ctx.save();
      ctx.strokeStyle = "#e6e6a5";
      ctx.lineWidth = 1.5;
      for (let offset = -6; offset <= 6; offset += 6) {
        ctx.globalAlpha = offset === 0 ? 0.60 : 0.35;
        ctx.beginPath();
        ctx.moveTo(player.x - dx * 7 + dy * offset, player.y - dy * 7 - dx * offset - 4);
        ctx.lineTo(player.x - dx * 25 + dy * offset, player.y - dy * 25 - dx * offset - 4);
        ctx.stroke();
      }
      ctx.restore();
    } else if (player.dodge && !reducedMotion.matches) {
      const dx = Math.cos(player.dodge.angle);
      const dy = Math.sin(player.dodge.angle) * groundY;
      const fade = Math.max(0, 1 - player.dodge.phase * 0.75);
      const isWizard = run.heroClass === "wizard";
      const soft = isWizard ? "#9fd4ff" : "#cbe2c0";
      const bright = isWizard ? "#e8f6ff" : "#eaf4dc";
      ctx.save();
      ctx.lineCap = "round";
      for (const [offset, height, length, color, opacity] of [
        [-7, 17, 18, soft, 0.45],
        [-2, 10, 24, bright, 0.7],
        [4, 15, 20, bright, 0.6],
        [8, 7, 15, soft, 0.4]
      ] as const) {
        ctx.globalAlpha = fade * opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = offset === -2 ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(player.x - dx * 6 + dy * offset, player.y - dy * 6 - dx * offset - height);
        ctx.lineTo(player.x - dx * (6 + length) + dy * offset, player.y - dy * (6 + length) - dx * offset - height);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const ring of rings) {
      const phase = ring.age / ring.duration;
      if (!ring.lane) {
        drawRing(ring.x, ring.y, ring.fixedRadius ? ring.radius : ring.radius * (0.5 + 0.55 * phase), ring.color, 1 - phase, true);
      } else {
        ctx.save();
        ctx.translate(ring.x, ring.y);
        ctx.scale(1, groundY);
        ctx.rotate(ring.angle ?? 0);
        ctx.fillStyle = ring.color;
        ctx.globalAlpha = (1 - phase) * 0.27;
        ctx.fillRect(0, -ring.lane, ring.radius, ring.lane * 2);
        ctx.restore();
      }
    }
    for (const hazard of hazards) {
      drawRing(hazard.x, hazard.y, hazard.radius, hazard.color ?? "#cfde6b", Math.min(0.85, hazard.lifetime * 2), true);
    }
  }

  function drawPlayerProjectiles() {
    for (const shot of playerProjectiles) {
      const dx = Math.cos(shot.angle);
      const dy = Math.sin(shot.angle) * groundY;
      const isCinder = shot.kind === "cinder";
      const isDash = shot.kind === "dashBolt";
      const tail = isCinder ? 18 : isDash ? 14 : shot.finisher ? 13 : 10;
      const glowColor = isCinder ? "#ff9848" : isDash ? "#b8f2ff" : "#78c8ff";
      const coreColor = isCinder ? "#fff4be" : "#ffffff";
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = glowColor;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = shot.radius * 0.95;
      ctx.beginPath();
      ctx.moveTo(shot.x, shot.y - 10);
      ctx.lineTo(shot.x - dx * tail, shot.y - dy * tail - 10);
      ctx.stroke();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y - 10, shot.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(shot.x + dx * 1.2, shot.y - 10 + dy * 1.2, shot.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    if (disposed || document.hidden || portrait.matches) return;
    ctx.save();
    ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 270, 0, 0);
    terrain.draw(ctx, time, floors[run.floor].theme);
    if (shake > 0 && !reducedMotion.matches) {
      ctx.translate(Math.round(Math.sin(time * 237) * shake * 12), Math.round(Math.cos(time * 189) * shake * 8));
    }
    enemies.forEach(drawWarning);
    drawSkillEffects();
    for (const ghost of afterimages) {
      drawPlayer(ctx, ghost.x, ghost.y, {
        heroClass: ghost.heroClass, angle: ghost.angle, dodge: { angle: ghost.angle, phase: ghost.phase },
        ghost: (ghost.life / ghost.maxLife) * 0.42
      });
    }
    const actors = [player, ...enemies].sort((a, b) => a.y - b.y);
    for (const actor of actors) {
      if (actor === player) {
        const { walkAngle, moving, speed, walk, attack, dodge, flash, hurt } = player;
        if (attack?.skillId === "rush" && Math.sin(attack.angle) < -0.5) drawRushShield(attack);
        if (attack && Math.sin(attack.angle) < -0.5) drawSwing(ctx, actor.x, actor.y, attack);
        drawPlayer(ctx, actor.x, actor.y, {
          heroClass: run.mode === "title" ? selectedHeroClass : run.heroClass, angle: walkAngle, moving, speed, walk, attack, dodge, time, hurt, flash: flash / 0.15
        });
        if (attack?.skillId === "rush" && Math.sin(attack.angle) >= -0.5) drawRushShield(attack);
      } else {
        const { type, angle, moving, walk, windup, strike, dead, flash, attackType, variant, slow } = actor;
        drawEnemy(ctx, actor.x, actor.y, {
          type, angle, moving, walk, time, dead: actor.retreat > 0 ? 1 - actor.retreat / bossRules.retreat : dead,
          variant, flash: flash / 0.115, bossPhase: actor.phaseIndex, exposed: actor.exposed > 0,
          slowed: slow > 0,
          charging: windup > 0 && !!enemyAttacks[attackType].heavy,
          windup: windup > 0 ? 1 - windup / actor.windupDuration : 0,
          strike: strike > 0 ? 1 - strike / enemyStrikeDuration * 0.64 : 0
        });
      }
    }
    if (player.attack && Math.sin(player.attack.angle) >= -0.5) drawSwing(ctx, player.x, player.y, player.attack);
    drawPlayerProjectiles();
    for (const shot of projectiles) {
      if (shot.delay > 0) continue;
      drawRing(shot.x, shot.y, 8, shot.ringColor ?? "#bbdd7a", 0.8, true);
      ctx.fillStyle = shot.coreColor ?? "#c9e593";
      ctx.beginPath();
      ctx.arc(shot.x, shot.y - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const enemy of enemies) {
      if (enemy.phases || enemy.health <= 0 || enemy.health === enemy.maxHealth) continue;
      const x = Math.round(enemy.x) - 10;
      const y = Math.round(enemy.y) - 36;
      ctx.fillStyle = "#19201a";
      ctx.fillRect(x - 1, y - 1, 22, 5);
      ctx.fillStyle = "#544339";
      ctx.fillRect(x, y, 20, 3);
      ctx.fillStyle = enemy.slow > 0 ? "#7bd4f5" : "#b77851";
      ctx.fillRect(x, y, Math.ceil(20 * enemy.health / enemy.maxHealth), 3);
    }
    for (const particle of particles) {
      ctx.globalAlpha = Math.min(1, particle.life / particle.maxLife * 2);
      ctx.fillStyle = particle.color;
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size - 1);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.5;
    for (const number of numbers) {
      const x = Math.round(number.x);
      const y = Math.round(number.y);
      ctx.globalAlpha = clamp(number.life / 0.19, 0, 1);
      ctx.font = "bold " + (number.kind === "crit" ? 16 : number.kind === "heavy" ? 14 : 11) + "px monospace";
      ctx.strokeStyle = "#24251a";
      ctx.fillStyle = number.kind === "hurt" ? "#ff9980" : number.kind === "heavy" ? "#e6f6a4"
        : number.kind === "crit" ? "#fff1a5" : "#ffd385";
      ctx.strokeText(number.value, x, y);
      ctx.fillText(number.value, x, y);
    }
    ctx.restore();
  }

  function frame(timestamp: number) {
    if (disposed) return;
    const elapsed = lastTimestamp === undefined ? 0 : (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    if (!document.hidden && !portrait.matches) {
      const actions = input.read();
      if (actions.gamepadActive && !controllerNeedsAudio && arenaAudio.enabled && !arenaAudio.ready) {
        controllerNeedsAudio = true;
        updateSound();
      }
      const mode = run.mode;
      if (mode === "title") {
        const classRadios = [...(startPanel.querySelectorAll?.<HTMLInputElement>('input[name="heroClass"]') ?? [])];
        const diffRadios = [...(startPanel.querySelectorAll?.<HTMLInputElement>('input[name="difficulty"]') ?? [])];
        const radios = [...classRadios, ...diffRadios];
        const active = document.activeElement;
        if (actions.navigate && radios.length) {
          const choices = [...radios, startButton];
          const index = choices.findIndex(choice => choice === active);
          choices[(index + actions.navigate + choices.length) % choices.length].focus({ preventScroll: true });
        } else if (actions.confirmPressed) {
          const classRadio = classRadios.find(radio => radio === active);
          const diffRadio = diffRadios.find(radio => radio === active);
          if (classRadio) {
            selectClass(classRadio.value);
            commit();
            startButton.focus({ preventScroll: true });
          } else if (diffRadio) {
            selectDifficulty(diffRadio.value);
            commit();
            startButton.focus({ preventScroll: true });
          } else if (active === startButton) startGame();
        }
      } else if (mode === "paused") {
        if (actions.pausePressed || actions.confirmPressed) togglePause();
      } else if (mode === "play" && actions.pausePressed) {
        togglePause();
      } else if (mode === "play") {
        if (engaged && player.health > 0) run.elapsed += elapsed;
        engaged ||= !!(actions.x || actions.y || actions.attackPressed || actions.attackHeld
          || actions.rushPressed || actions.bellPressed || actions.dodgePressed);
        update(Math.min(elapsed, 0.05), actions);
      } else {
        update(Math.min(elapsed, 0.05), actions);
      }
      if (mode === "clear") {
        if (actions.confirmPressed) advanceFloor();
      } else if (mode === "won" || mode === "lost") {
        if (actions.navigate && !retryButton.hidden) {
          (document.activeElement === retryButton ? replayButton : retryButton).focus({ preventScroll: true });
        }
        if (actions.confirmPressed) {
          if (!retryButton.hidden && document.activeElement === retryButton) retryFloor();
          else replay();
        }
      }
      commit();
    }
  }

  function restart() {
    if (portrait.matches || run.mode === "title") return;
    selectedHeroClass = run.heroClass;
    selectedDifficulty = hud.difficulty = run.difficulty;
    syncClassHud(selectedHeroClass);
    showTitle();
  }

  function replay() {
    if (run.mode === "won") showTitle();
    else if (run.mode === "lost") restart();
  }

  function selectClass(value?: string) {
    if (!value || !Object.hasOwn(classes, value)) return;
    selectedHeroClass = value as HeroClass;
    syncClassHud(selectedHeroClass);
    commit();
  }

  function selectDifficulty(value?: string) {
    if (!value || !Object.hasOwn(difficulties, value)) return;
    selectedDifficulty = hud.difficulty = value as Difficulty;
    hudDirty = true;
    commit();
  }

  function clearTransitionInput() {
    input.clear();
    cancelInputs();
    lastTimestamp = undefined;
  }

  function focusScreen() {
    commit();
    const focused: Partial<Record<GameMode, HTMLElement>> = { title: startButton, paused: resumeButton, clear: continueButton,
      won: replayButton, lost: retryButton };
    (focused[run.mode] ?? canvas).focus({ preventScroll: true });
  }

  function showTitle() {
    if (portrait.matches && run.mode !== "play") return;
    clearTransitionInput();
    setMode("title");
    syncClassHud(selectedHeroClass);
    updateBossHud();
    if (!portrait.matches) focusScreen();
  }

  function startGame() {
    if (portrait.matches || run.mode !== "title") return;
    selectClass(startPanel.querySelector?.<HTMLInputElement>('input[name="heroClass"]:checked')?.value);
    selectDifficulty(startPanel.querySelector?.<HTMLInputElement>('input[name="difficulty"]:checked')?.value);
    reset();
    focusScreen();
  }

  function togglePause() {
    if (portrait.matches || (run.mode !== "play" && run.mode !== "paused")) return;
    clearTransitionInput();
    setMode(run.mode === "play" ? "paused" : "play");
    focusScreen();
  }

  function syncOrientation() {
    const paused = portrait.matches;
    if (hud.portrait === paused) return;
    if (paused) landscapeFocus = document.activeElement as HTMLElement | null;
    clearTransitionInput();
    hud.portrait = paused;
    hudDirty = true;
    commit();
    if (paused) rotatePrompt.focus({ preventScroll: true });
    else if (landscapeFocus && screen.contains(landscapeFocus)) landscapeFocus.focus({ preventScroll: true });
    else focusScreen();
  }

  const input = makeInput({
    onReset: restart,
    onSound: toggleSound,
    onModeChange: updateInputHints,
    onGesture(event) {
      if ((event as KeyboardEvent).code !== "KeyM" && !(event.target as Element | null)?.closest?.("#sound")) unlockSound();
    },
    onClear: cancelInputs
  });
  listen(document, "visibilitychange", () => { clearTransitionInput(); });

  async function toggleFullscreen() {
    if (portrait.matches) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playfield.requestFullscreen();
    } catch {
      hud.fullscreenAvailable = false;
      hudDirty = true;
    }
    if (!portrait.matches) focusScreen();
  }
  listen(document, "fullscreenchange", () => {
    hud.fullscreenActive = Boolean(document.fullscreenElement);
    hudDirty = true;
    commit();
  });

  updateInputHints();
  reset();
  showTitle();
  updateSound();
  listen(portrait, "change", syncOrientation);
  syncOrientation();
  commit();

  return { canvas, frame, render, destroy() {
    disposed = true;
    input.dispose();
    disposals.forEach(dispose => dispose());
    ui.destroy();
  } };
}
