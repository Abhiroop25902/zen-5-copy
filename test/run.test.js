import assert from "node:assert/strict";
import test from "node:test";
import { createGame } from "../src/game.ts";
import * as originalTower from "../src/tower.ts";

const mediumBestKey = "briar-stair-tower-v2-best-medium";
const legacyBestKey = "moss-and-mace-tower-v1-best";

function game({ hardSecondFloor = false, storage = new Map(), rushFixture, startsInPortrait = false,
  autoStart = !startsInPortrait, difficulty = "medium" } = {}) {
  const nodes = new Map();
  const document = new EventTarget();
  const portrait = Object.assign(new EventTarget(), { matches: startsInPortrait });
  document.getElementById = id => {
    if (!nodes.has(id)) {
      const element = new EventTarget();
      Object.assign(element, {
        hidden: false, textContent: "", style: { setProperty(name, value) { this[name] = value; } },
        classList: { toggle() {} }, setAttribute() {},
        focus() { document.activeElement = this; },
        contains(node) { return node != null && node !== nodes.get("rotate-prompt"); },
        getContext() { return new Proxy({}, { get: (_, key) => key === "fillText"
          ? value => picture.numbers.push(value) : key === "strokeRect"
            ? (_, y, length, width) => { picture.rushLane = { y, length, width }; } : () => {} }); }
      });
      nodes.set(id, element);
    }
    return nodes.get(id);
  };
  const get = document.getElementById;
  let selectedDifficulty = difficulty;
  get("start-panel").querySelector = () => ({ value: selectedDifficulty });
  const picture = { enemies: [], numbers: [] };
  let timestamp = 0;
  let input = {};
  let handlers;
  const sounds = [];
  const arena = { ...originalTower,
    enemyTypes: structuredClone(originalTower.enemyTypes),
    enemyAttacks: structuredClone(originalTower.enemyAttacks),
    floors: structuredClone(originalTower.floors),
    playerStats: { ...originalTower.playerStats, critChance: 0 },
  };
  // Small fixtures keep the full run state machine test independent of combat balance.
  arena.enemyTypes.dummy = { health: 1, speed: 0, attacks: ["bite"] };
  arena.enemyTypes.wall = { health: 9999, speed: 95, attacks: ["bite"] };
  arena.floors.forEach((floor, index) => {
    floor.timeBudget = 60;
    delete floor.phases;
    floor.spawns = [{ type: hardSecondFloor && index === 1 ? "wall" : "dummy", x: 232, y: 158 }];
  });
  if (hardSecondFloor) arena.playerStats.maxHealth = 12;
  rushFixture?.(arena);
  const mount = callbacks => {
    handlers = callbacks;
    return {
      render(view) {
        const result = view.mode === "won" || view.mode === "lost";
        get("screen").hidden = view.portrait;
        get("rotate-prompt").hidden = !view.portrait;
        get("start-panel").hidden = view.mode !== "title";
        get("pause-panel").hidden = view.mode !== "paused";
        get("clear-panel").hidden = view.mode !== "clear";
        get("outcome").hidden = !result;
        get("retry").hidden = view.mode === "won";
        get("score-summary").hidden = !result;
        get("legacy-score-summary").hidden = !view.result.legacyBest;
        get("health-value").textContent = `${view.health} / ${view.maxHealth}`;
        get("wave-label").textContent = `Floor ${view.floor} / ${view.totalFloors}`;
        get("clear-title").textContent = view.clear.title;
        get("outcome-title").textContent = view.result.title;
        get("result-score").textContent = view.result.score;
        get("result-difficulty").textContent = view.result.difficulty;
        get("result-legacy-best").textContent = view.result.legacyBest;
        get("boss-hud").hidden = !view.boss;
        get("boss-charge").hidden = view.boss?.charge == null;
        get("boss-health").value = view.boss?.health ?? 0;
        get("boss-health").max = view.boss?.maxHealth ?? 1;
        get("boss-status").textContent = view.boss?.status ?? "";
        for (const skill of ["rush", "bell"]) {
          const { remaining, total } = view.cooldowns[skill];
          get(`${skill}-status`).textContent = remaining > 0 ? `${Math.ceil(remaining)}s` : "Ready";
          get(`touch-${skill}`).style["--cooldown-progress"] = remaining / total;
        }
      },
      destroy() {}
    };
  };
  const deterministic = callback => {
    const previous = Math.random;
    Math.random = () => 0.5;
    try { return callback(); } finally { Math.random = previous; }
  };
  const engine = deterministic(() => createGame({ document, mount, tower: arena,
    matchMedia: query => query === "(orientation: portrait)" ? portrait : { matches: false },
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    terrain: { draw(ctx, time, theme) { picture.enemies.length = 0; picture.numbers.length = 0; picture.theme = theme; } },
    sprites: {
      drawPlayer(ctx, x, y, pose) { picture.player = { x, y, ...pose }; },
      drawEnemy(ctx, x, y, pose) { picture.enemies.push({ x, y, ...pose }); },
      drawSwing() {}
    },
    audio: { enabled: true, ready: true, play(sound) { sounds.push(sound); } },
    makeInput: () => ({ read: () => ({ x: 0, y: 0, ...input }), clear() { input = {}; }, dispose() {} })
  }));
  function step(actions = {}, milliseconds = 1000 / 60) {
    input = actions.rushPressed && actions.rushReleased === undefined ? { ...actions, rushReleased: true } : actions;
    engine.frame(timestamp += milliseconds);
    engine.render();
    input = {};
  }
  function tick(seconds, actions = {}) {
    input = actions.rushPressed && actions.rushReleased === undefined ? { ...actions, rushReleased: true } : actions;
    for (let i = 0; i < Math.ceil(seconds * 60); i++) engine.frame(timestamp += 1000 / 60);
    engine.render();
    input = {};
  }
  const actionsById = { "start-game": "start", "continue-floor": "advance", retry: "retry", replay: "replay",
    reset: "reset", pause: "pause", resume: "resume" };
  const click = id => deterministic(() => handlers[actionsById[id]]());
  function rotate(matches) {
    portrait.matches = matches;
    portrait.dispatchEvent(new Event("change"));
  }
  if (autoStart) click("start-game");
  engine.render();
  return { step, tick, click, get, storage, sounds, rotate, document, picture,
    select(value) { selectedDifficulty = value; handlers.selectDifficulty(value); }
  };
}

test("the tower waits for Continue, reveals score only on victory and keeps the best on replay", () => {
  const storage = new Map([[legacyBestKey, "11000"]]);
  const { tick, click, get, picture } = game({ storage });
  for (let floor = 1; floor <= 15; floor++) {
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 15`);
    assert.equal(get("outcome").hidden, true);
    tick(0.65, { attackHeld: true });
    assert.equal(picture.theme, ["moss-court", "flooded-cloister", "lantern-foundry"][Math.floor((floor - 1) / 5)]);
    if (floor === 15) break;
    assert.equal(get("clear-panel").hidden, false);
    assert.equal(get("clear-title").textContent, `Floor ${floor} cleared`);
    assert.equal(get("result-score").textContent, "");
    tick(2);
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 15`);
    click("continue-floor");
    click("continue-floor");
  }
  assert.equal(get("outcome-title").textContent, "Tower cleared");
  assert.equal(Number(get("result-score").textContent.replaceAll(",", "")), 16050);
  assert.equal(storage.get(mediumBestKey), "16050");
  assert.equal(get("legacy-score-summary").hidden, false);
  assert.equal(get("result-legacy-best").textContent, "11,000");
  click("replay");
  assert.equal(get("start-panel").hidden, false);
  click("start-game");
  assert.equal(get("wave-label").textContent, "Floor 1 / 15");
  assert.equal(get("outcome").hidden, true);
  assert.equal(storage.get(legacyBestKey), "11000");
  assert.equal(storage.get(mediumBestKey), "16050");
});

test("defeat banks cleared floors, retry restores floor-entry health, and reset starts a scored run", () => {
  const { tick, click, get, storage } = game({ hardSecondFloor: true });
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get(mediumBestKey), "1070");
  click("retry");
  assert.equal(get("wave-label").textContent, "Floor 2 / 15");
  assert.equal(get("health-value").textContent, "12 / 12");
  tick(9, { attackHeld: true });
  assert.equal(get("score-summary").hidden, false);
  assert.equal(storage.get(mediumBestKey), "1070");
  click("replay");
  assert.equal(get("start-panel").hidden, true);
  assert.equal(get("wave-label").textContent, "Floor 1 / 15");
  assert.equal(get("health-value").textContent, "12 / 12");
  storage.set(mediumBestKey, "2000");
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(storage.get(mediumBestKey), "2000");
});

function rushEncounter(attack, x = 260, y = 158) {
  return game({ rushFixture(arena) {
    arena.enemyTypes.opponent = { health: 9999, speed: 0, attacks: [attack] };
    arena.floors[0].spawns = [{ type: "opponent", x, y }];
  } });
}

for (const [attack, description] of [["lunge", "melee"], ["charge", "charge"], ["spit", "projectile"], ["hex", "ground effect"]]) {
  test(`Shield Rush blocks ${description} damage on activation`, () => {
    function prepare() {
      const combat = rushEncounter(attack, attack === "lunge" ? 232 : 260);
      if (attack === "lunge") {
        for (let frame = 0; frame < 20 && !combat.sounds.includes("lungeTell"); frame++) {
          combat.step({ x: 1 }, 50);
        }
        assert.ok(combat.sounds.includes("lungeTell"));
      } else {
        combat.step({ x: 1 });
      }
      return combat;
    }

    const unprotected = prepare();
    const protectedRun = prepare();
    for (let frame = 0; frame < 120; frame++) {
      unprotected.step();
      const hit = unprotected.sounds.includes("hurt");
      protectedRun.step(hit ? { rushPressed: true } : {});
      if (hit) {
        assert.equal(protectedRun.get("health-value").textContent, "100 / 100");
        return;
      }
    }
    assert.fail(`Expected a ${description} hit without Shield Rush`);
  });
}

test("Shield Rush protects at a wall through recovery and the final update only", () => {
  for (const [rushUpdates, health] of [[12, "100 / 100"], [15, "100 / 100"], [16, "83 / 100"]]) {
    const { get, sounds, step, tick } = rushEncounter("hex", 170, 126);
    tick(1.8, { x: -1 });
    for (let frame = 0; frame < 180 && sounds.filter(sound => sound === "lungeTell").length < 2; frame++) step();
    assert.deepEqual(sounds, ["lungeTell", "hex", "lungeTell"]);

    // The hex fires on update 62. Rush moves through update 10 and completes on 15 at 60 Hz.
    for (let frame = 0; frame < 62 - rushUpdates; frame++) step();
    step({ x: -1, rushPressed: true });
    for (let frame = 1; frame < rushUpdates; frame++) step();
    assert.ok(sounds.includes("rush"));
    assert.equal(sounds.filter(sound => sound === "hex").length, 2);
    assert.equal(get("health-value").textContent, health, `hex on Rush update ${rushUpdates}`);
  }
});

test("Shield Rush protection follows the animation through a hit pause", () => {
  for (const [wait, updates, health] of [[47, 18, "100 / 100"], [46, 19, "83 / 100"]]) {
    const { get, sounds, step } = game({ rushFixture(arena) {
      arena.enemyAttacks.hex.radius = 60;
      arena.enemyTypes.caster = { health: 9999, speed: 0, attacks: ["hex"] };
      arena.enemyTypes.target = { health: 9999, speed: 0, attacks: ["bite"] };
      arena.floors[0].spawns = [{ type: "caster", x: 360, y: 158 }, { type: "target", x: 270, y: 158 }];
    } });
    for (let frame = 0; frame < 60 && !sounds.includes("lungeTell"); frame++) step({ x: 1 });
    assert.ok(sounds.includes("lungeTell"));

    // Back up from the hex so Rush returns to its target after hitting the other foe.
    for (let frame = 0; frame < wait; frame++) step(frame < 18 ? { x: -1 } : {});
    step({ x: 1, rushPressed: true });
    for (let frame = 1; frame < updates - 1; frame++) step();
    assert.ok(sounds.includes("riseImpact"));
    assert.ok(!sounds.includes("hex"));
    step();
    assert.ok(sounds.includes("hex"));
    assert.equal(get("health-value").textContent, health, `hex on frame ${updates} including hit pause`);
  }
});

test("reset during Shield Rush and retry after defeat restore normal damage rules", () => {
  const { click, get, step, tick } = game({ rushFixture(arena) {
    arena.playerStats.maxHealth = 17;
    arena.enemyTypes.caster = { health: 9999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "caster", x: 260, y: 158 }];
  } });
  step({ rushPressed: true });
  assert.notEqual(get("rush-status").textContent, "Ready");

  for (const action of ["reset", "retry"]) {
    click(action);
    assert.equal(get("rush-status").textContent, "Ready");
    assert.equal(get("health-value").textContent, "17 / 17");
    step({ x: 1 });
    tick(2);
    assert.equal(get("health-value").textContent, "0 / 17");
    assert.equal(get("outcome").hidden, false);
  }
});

test("portrait pauses cooldowns and floor score time and restores the clear screen", () => {
  const { tick, click, get, storage, rotate, document } = game({ hardSecondFloor: true, startsInPortrait: true });
  assert.equal(get("screen").hidden, true);
  assert.equal(get("rotate-prompt").hidden, false);
  tick(0.65, { attackHeld: true });
  assert.equal(get("clear-panel").hidden, true);

  rotate(false);
  assert.equal(get("rotate-prompt").hidden, true);
  assert.equal(document.activeElement, get("start-game"));
  click("start-game");
  assert.equal(document.activeElement, get("arena"));
  tick(0.06, { rushPressed: true });
  const cooldown = get("rush-status").textContent;
  const progress = () => get("touch-rush").style["--cooldown-progress"];
  const progressBeforeRotation = progress();
  assert.notEqual(cooldown, "Ready");
  assert.ok(progressBeforeRotation > 0 && progressBeforeRotation < 1);

  rotate(true);
  tick(61, { attackHeld: true });
  assert.equal(get("rush-status").textContent, cooldown);
  assert.equal(progress(), progressBeforeRotation);
  rotate(false);
  tick(0.65);
  assert.ok(progress() < progressBeforeRotation);
  assert.equal(get("clear-panel").hidden, false);

  rotate(true);
  click("continue-floor");
  tick(0.1, { confirmPressed: true });
  rotate(false);
  assert.equal(get("wave-label").textContent, "Floor 1 / 15");
  assert.equal(document.activeElement, get("continue-floor"));
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get(mediumBestKey), "1070");
});

test("Continue readies both skills and scored retry banks each floor only once", () => {
  const combat = game({ difficulty: "hard", hardSecondFloor: true, rushFixture(arena) {
    arena.enemyTypes.retryFoe = { health: 20, speed: 0, attacks: ["bite"] };
    arena.floors[1].spawns = [{ type: "retryFoe", x: 229, y: 158 }];
    arena.floors[2].spawns = [{ type: "wall", x: 229, y: 158 }];
  } });
  combat.step({ rushPressed: true });
  combat.tick(0.5);
  assert.equal(combat.get("clear-panel").hidden, false);
  assert.notEqual(combat.get("rush-status").textContent, "Ready");
  combat.click("continue-floor");
  assert.equal(combat.get("rush-status").textContent, "Ready");
  combat.tick(3, { x: 0.01 });
  assert.equal(combat.get("outcome-title").textContent, "The Paladin fell");
  assert.equal(combat.get("result-difficulty").textContent, "Hard");
  const key = "briar-stair-tower-v2-best-hard";
  assert.equal(combat.storage.get(key), "1338");
  assert.equal(combat.storage.has(mediumBestKey), false);

  combat.click("retry");
  assert.equal(combat.get("health-value").textContent, "12 / 12");
  assert.equal(combat.get("bell-status").textContent, "Ready");
  combat.step({ bellPressed: true });
  combat.tick(0.8);
  assert.equal(combat.get("clear-panel").hidden, false);
  assert.notEqual(combat.get("bell-status").textContent, "Ready");
  combat.click("continue-floor");
  assert.equal(combat.get("bell-status").textContent, "Ready");
  combat.tick(3, { x: 0.01 });
  assert.equal(combat.get("result-score").textContent, "2,676");
  assert.equal(combat.storage.get(key), "2676");
});

test("Start and manual Pause separate menu selection from the live fight", () => {
  const { click, get, picture, rotate, select, step, tick } = game({ autoStart: false });
  assert.equal(get("start-panel").hidden, false);
  select("easy");
  tick(2, { attackHeld: true, x: 1 });
  assert.equal(get("start-panel").hidden, false);
  assert.equal(picture.player.x, 211);
  click("start-game");
  step({ rushPressed: true });
  step();
  click("pause");
  const progress = get("touch-rush").style["--cooldown-progress"];
  const position = picture.player.x;
  rotate(true);
  tick(2, { attackHeld: true, confirmPressed: true });
  rotate(false);
  tick(1);
  assert.equal(get("pause-panel").hidden, false);
  assert.equal(get("touch-rush").style["--cooldown-progress"], progress);
  assert.equal(picture.player.x, position);
  click("resume");
  tick(0.5);
  assert.equal(get("pause-panel").hidden, true);
  assert(get("touch-rush").style["--cooldown-progress"] < progress);
});

test("a ready Rush pressed during a basic swing starts once after the swing", () => {
  const { get, sounds, step, tick } = rushEncounter("hex", 300);
  step({ attackHeld: true });
  step({ rushPressed: true });
  assert.equal(get("rush-status").textContent, "Ready");
  tick(0.7);
  assert.notEqual(get("rush-status").textContent, "Ready");
  assert.equal(sounds.filter(sound => sound === "rush").length, 1);
});

test("Shield Rush carries two targets in front and never hits an off-lane target", () => {
  const { picture, step, tick } = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.floors[0].spawns = [
      { type: "target", x: 239, y: 151 },
      { type: "target", x: 279, y: 174 },
      { type: "target", x: 244, y: 198 }
    ];
  } });
  step({ rushPressed: true });
  tick(0.21);
  assert.equal(picture.player.attack.hit.size, 2);
  assert.equal(picture.player.attack.impact, true);
  for (const enemy of picture.enemies.slice(0, 2)) assert(enemy.x >= picture.player.x + 14.9);
  assert.equal(picture.enemies[2].x, 244);
  tick(0.18);
  assert.equal(picture.player.attack, null);
});

function keeperFight(difficulty, x = 265) {
  return game({ difficulty, rushFixture(arena) {
    arena.floors[0].phases = [{ moves: ["keeperCharge"] }];
    arena.floors[0].spawns = [{ type: "keeper", x, y: 158 }];
    arena.enemyTypes.keeper.speed = 0;
  } });
}

test("the Keeper's heavy hit is survivable on Easy and Medium and lethal on Hard", () => {
  for (const [difficulty, health] of [["easy", 42], ["medium", 20], ["hard", 0]]) {
    const { get, step, tick } = keeperFight(difficulty);
    step({ x: 0.01 });
    tick(2.6);
    assert.equal(get("health-value").textContent, health + " / 100");
  }
  const { get, step, tick } = keeperFight("hard");
  step({ x: 0.01 });
  tick(0.65);
  assert.equal(get("boss-charge").hidden, false);
  tick(0.5, { y: 1 });
  tick(1.3);
  assert.equal(get("health-value").textContent, "100 / 100");
});

test("basic hits interrupt a heavy charge and expose the boss to increased damage", () => {
  const { get, step, tick } = keeperFight("medium", 244);
  step({ x: 0.01 });
  tick(0.65);
  assert.equal(get("boss-charge").hidden, false);
  tick(0.52, { attackHeld: true });
  assert.equal(get("boss-charge").hidden, true);
  assert.equal(get("boss-status").textContent, "Staggered");
  const exposedHealth = get("boss-health").value;
  tick(0.34, { attackHeld: true });
  assert(exposedHealth - get("boss-health").value >= 15);
  assert.equal(get("health-value").textContent, "100 / 100");
});

test("Dodge protects the last moving update and damage resumes on the next update", () => {
  for (const [updates, expectedHealth] of [[11, "100 / 100"], [12, "83 / 100"]]) {
    const { get, step, sounds } = game({ rushFixture(arena) {
      arena.enemyAttacks.hex.radius = 72;
      arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
      arena.floors[0].spawns = [{ type: "caster", x: 264, y: 158 }];
    } });
    step({ x: 0.01 });
    for (let frame = 0; frame < 60 && !sounds.includes("lungeTell"); frame++) step();
    assert(sounds.includes("lungeTell"));
    for (let frame = 0; frame < 62 - updates; frame++) step();
    step({ dodgeDirection: { x: 1, y: 0 } });
    for (let frame = 1; frame < updates; frame++) step();
    assert(sounds.includes("hex"));
    assert.equal(get("health-value").textContent, expectedHealth);
  }
});

test("healing cannot rewind a phase and the boss's living summons retreat before clear", () => {
  const { get, step, tick, picture } = game({ rushFixture(arena) {
    arena.enemyTypes.rootbinder.health = 60;
    arena.enemyTypes.rootbinder.speed = 0;
    arena.enemyTypes.mender.speed = 0;
    arena.enemyAttacks.testWait = { ...arena.enemyAttacks.bite, setup: 0 };
    arena.floors[0].spawns = [{ type: "rootbinder", x: 237, y: 158 }];
    arena.floors[0].phases = [
      { moves: ["testWait"] },
      { threshold: 0.80, moves: ["testWait"], summons: [{ type: "mender", x: 320, y: 117 }] },
      { threshold: 0.30, moves: ["testWait"] }
    ];
  } });
  step({ bellPressed: true });
  tick(0.95);
  const wounded = get("boss-health").value;
  assert(wounded < 48);
  assert.equal(picture.enemies.find(enemy => enemy.type === "rootbinder").bossPhase, 1);
  assert.equal(picture.enemies.filter(enemy => enemy.type === "mender").length, 1);
  tick(1.5);
  assert(get("boss-health").value > 48);
  assert.equal(picture.enemies.find(enemy => enemy.type === "rootbinder").bossPhase, 1);
  for (let frame = 0; frame < 210 && !get("boss-hud").hidden; frame++) step({ attackHeld: true });
  assert.equal(get("boss-hud").hidden, true);
  assert.equal(picture.enemies.filter(enemy => enemy.type === "mender").length, 1);
  assert.equal(get("clear-panel").hidden, true);
  tick(1);
  assert.equal(get("clear-panel").hidden, false);
});

test("boss health uses run difficulty and phase resistance reduces later damage", () => {
  function fight(difficulty) {
    return game({ difficulty, rushFixture(arena) {
      arena.enemyTypes.rootbinder.health = 100;
      arena.enemyTypes.rootbinder.speed = 0;
      arena.enemyAttacks.testWait = { ...arena.enemyAttacks.bite, setup: 0 };
      arena.floors[0].spawns = [{ type: "rootbinder", x: 237, y: 158 }];
      arena.floors[0].phases = [
        { damageTaken: 1, moves: ["testWait"] },
        { threshold: 0.8, damageTaken: 0.5, moves: ["testWait"] }
      ];
    } });
  }
  const easy = fight("easy");
  const medium = fight("medium");
  const hard = fight("hard");
  assert.equal(easy.get("boss-health").max, 90);
  assert.equal(medium.get("boss-health").max, 100);
  assert.equal(hard.get("boss-health").max, 130);
  medium.step({ attackHeld: true });
  medium.tick(0.2);
  assert.equal(medium.get("boss-health").value, 92);
  medium.tick(0.2);
  medium.step({ bellPressed: true });
  medium.tick(0.8);
  assert.equal(medium.picture.enemies[0].bossPhase, 1);
  assert.equal(medium.get("boss-health").value, 64);
  medium.step({ attackHeld: true });
  medium.tick(0.2);
  assert.equal(medium.get("boss-health").value, 60);
});

test("holding Rush aims until release and cancel never casts it", () => {
  const combat = rushEncounter("hex", 360);
  combat.step({ rushPressed: true, rushHeld: true, rushReleased: false });
  combat.tick(0.2, { rushHeld: true, y: 1 });
  assert.equal(combat.get("rush-status").textContent, "Ready");
  assert.equal(combat.sounds.filter(sound => sound === "rush").length, 0);
  combat.step({ rushReleased: true });
  combat.tick(0.1);
  assert.notEqual(combat.get("rush-status").textContent, "Ready");
  assert.equal(combat.sounds.filter(sound => sound === "rush").length, 1);

  const canceled = rushEncounter("hex", 360);
  canceled.step({ rushPressed: true, rushHeld: true, rushReleased: false });
  canceled.step({ rushCanceled: true });
  canceled.tick(0.4);
  assert.equal(canceled.get("rush-status").textContent, "Ready");
  assert.equal(canceled.sounds.filter(sound => sound === "rush").length, 0);

  canceled.step({ rushCanceled: true, rushPressed: true, rushHeld: true, rushReleased: false });
  canceled.step({ rushReleased: true });
  assert.notEqual(canceled.get("rush-status").textContent, "Ready", "fresh press survives an earlier cancellation");
});

test("the Rush preview and travel stop at a boss charging into the shield", () => {
  const { get, picture, step, tick } = keeperFight("medium", 244);
  step({ x: 0.01 });
  tick(0.65);
  assert.equal(get("boss-charge").hidden, false);
  step({ rushPressed: true, rushReleased: false, rushHeld: true });
  assert.equal(picture.rushLane.width, 44);
  assert(picture.rushLane.length >= 32 && picture.rushLane.length <= 34);
  const shieldContact = picture.enemies[0].x - originalTower.skills.rush.shieldOffset;
  step({ rushReleased: true });
  tick(0.27);
  assert(Math.abs(picture.player.x - shieldContact) < 2);
});

test("L3 dodges along movement or the last facing when the stick is neutral", () => {
  const moving = rushEncounter("hex", 360);
  moving.step();
  const y = moving.picture.player.y;
  moving.step({ dodgePressed: true, y: -1 });
  moving.tick(0.17);
  assert(moving.picture.player.y < y - 24);

  const neutral = rushEncounter("hex", 360);
  neutral.step();
  neutral.step({ x: -1 });
  const x = neutral.picture.player.x;
  neutral.step({ dodgePressed: true });
  neutral.tick(0.17);
  assert(neutral.picture.player.x < x - 30);
});

test("a boss on floor six uses the next tier's health scale", () => {
  const combat = game({ difficulty: "hard", rushFixture(arena) {
    arena.enemyTypes.rootbinder.health = 100;
    arena.enemyTypes.rootbinder.speed = 0;
    arena.floors[5].phases = [{ moves: ["hex"] }];
    arena.floors[5].spawns = [{ type: "rootbinder", x: 320, y: 158 }];
  } });
  for (let floor = 0; floor < 5; floor++) {
    combat.tick(0.65, { attackHeld: true });
    assert.equal(combat.get("clear-panel").hidden, false);
    combat.click("continue-floor");
  }
  assert.equal(combat.get("wave-label").textContent, "Floor 6 / 15");
  assert.equal(combat.get("boss-health").max, 143);
});

test("pausing or rotating cancels a held Rush without casting on resume", () => {
  for (const action of ["pause", "rotate"]) {
    const combat = rushEncounter("hex", 360);
    combat.step({ rushPressed: true, rushHeld: true, rushReleased: false });
    if (action === "pause") {
      combat.click("pause");
      combat.click("resume");
    } else {
      combat.rotate(true);
      combat.rotate(false);
    }
    combat.step({ rushReleased: true });
    combat.tick(0.4);
    assert.equal(combat.get("rush-status").textContent, "Ready", action);
    assert.equal(combat.sounds.filter(sound => sound === "rush").length, 0, action);
  }
});


test("first and second combo hits connect near the edge of the first hit", () => {
  const combat = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.floors[0].spawns = [{ type: "target", x: 249, y: 158 }];
  } });
  combat.step({ attackHeld: true });
  combat.tick(0.2, { attackHeld: true });
  assert(combat.picture.numbers.includes("8"), "first hit should connect");
  combat.tick(0.3, { attackHeld: true });
  assert(combat.picture.numbers.includes("9"), "second hit should connect");
});
