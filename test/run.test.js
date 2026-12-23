import assert from "node:assert/strict";
import test from "node:test";
import { createGame } from "../src/game.ts";
import * as originalTower from "../src/tower.ts";

const mediumBestKey = "briar-stair-tower-v5-best-paladin-medium";
const v4BestKey = "briar-stair-tower-v4-best-paladin-medium";
const v4WizardBestKey = "briar-stair-tower-v4-best-wizard-medium";
const twentyFloorBestKey = "briar-stair-tower-v3-best-medium";
const fifteenFloorBestKey = "briar-stair-tower-v2-best-medium";
const legacyBestKey = "moss-and-mace-tower-v1-best";

function game({ hardSecondFloor = false, storage = new Map(), rushFixture, startsInPortrait = false,
  autoStart = !startsInPortrait, heroClass = "paladin", difficulty = "medium", reducedMotion = false } = {}) {
  const nodes = new Map();
  const document = new EventTarget();
  const portrait = Object.assign(new EventTarget(), { matches: startsInPortrait });
  let rotation = 0;
  document.getElementById = id => {
    if (!nodes.has(id)) {
      const element = new EventTarget();
      Object.assign(element, {
        hidden: false, textContent: "", style: { setProperty(name, value) { this[name] = value; } },
        classList: { toggle() {} }, setAttribute() {},
        focus() { document.activeElement = this; },
        contains(node) { return node != null && node !== nodes.get("rotate-prompt"); },
        getContext() {
          const draws = {
            fillText(value) { picture.numbers.push(value); },
            rotate(angle) { rotation = angle; },
            strokeRect(_, y, length, width) { picture.rushLane = { y, length, width, angle: rotation }; },
            ellipse(x, y, rx, ry) { picture.rings.push({ x, y, rx, ry }); }
          };
          return new Proxy(draws, { get: (context, key) => context[key] ?? (() => {}) });
        }
      });
      nodes.set(id, element);
    }
    return nodes.get(id);
  };
  const get = document.getElementById;
  let selectedHeroClass = heroClass;
  let selectedDifficulty = difficulty;
  get("start-panel").querySelector = selector => ({ value: selector?.includes("heroClass") ? selectedHeroClass : selectedDifficulty });
  const picture = { enemies: [], numbers: [], rings: [], ghosts: [] };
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
        get("legacy-score-summary").hidden = !view.result.v4Best && !view.result.twentyFloorBest && !view.result.fifteenFloorBest && !view.result.legacyBest;
        get("selected-class").value = view.heroClass;
        get("selected-difficulty").value = view.difficulty;
        get("health-value").textContent = `${view.health} / ${view.maxHealth}`;
        get("wave-label").textContent = `Floor ${view.floor} / ${view.totalFloors}`;
        get("clear-title").textContent = view.clear.title;
        get("outcome-title").textContent = view.result.title;
        get("result-score").textContent = view.result.score;
        get("result-class").textContent = view.result.heroClass;
        get("result-difficulty").textContent = view.result.difficulty;
        get("result-best").textContent = view.result.best;
        get("result-v4-best").textContent = view.result.v4Best;
        get("result-twenty-floor-best").textContent = view.result.twentyFloorBest;
        get("result-fifteen-floor-best").textContent = view.result.fifteenFloorBest;
        get("result-legacy-best").textContent = view.result.legacyBest;
        get("rush-label").textContent = view.skills.rush.label;
        get("bell-label").textContent = view.skills.bell.label;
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
    matchMedia: query => query === "(orientation: portrait)" ? portrait
      : query === "(prefers-reduced-motion: reduce)" ? { matches: reducedMotion } : { matches: false },
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    terrain: { draw(ctx, time, theme) {
      picture.enemies.length = picture.numbers.length = picture.rings.length = picture.ghosts.length = 0;
      picture.theme = theme;
    } },
    sprites: {
      drawPlayer(ctx, x, y, pose) {
        if (pose.ghost > 0) picture.ghosts.push({ x, y, ...pose });
        else picture.player = { x, y, ...pose };
      },
      drawEnemy(ctx, x, y, pose) { picture.enemies.push({ x, y, ...pose }); },
      drawSwing() {}
    },
    audio: { enabled: true, ready: true, play(sound) { sounds.push(sound); } },
    makeInput: () => ({ read: () => ({ x: 0, y: 0, rushAim: null, ...input }), clear() { input = {}; }, dispose() {} })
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
    selectClass(value) { selectedHeroClass = value; handlers.selectClass(value); },
    select(value) { selectedDifficulty = value; handlers.selectDifficulty(value); }
  };
}

test("the tower waits for Continue, reveals score only on victory and keeps the best on replay", () => {
  const storage = new Map([[legacyBestKey, "11000"], [fifteenFloorBestKey, "16050"], [twentyFloorBestKey, "21000"], [v4BestKey, "24500"]]);
  const { tick, step, click, get, picture } = game({ storage });
  const themes = ["moss-court", "flooded-cloister", "lantern-foundry", "glass-conservatory", "ashen-belfry"];
  for (let floor = 1; floor <= 25; floor++) {
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 25`);
    assert.equal(get("outcome").hidden, true);
    if (floor === 20) step({ rushPressed: true });
    if (floor === 21) assert.equal(get("rush-status").textContent, "Ready");
    tick(0.65, { attackHeld: true });
    assert.equal(picture.theme, themes[Math.floor((floor - 1) / 5)]);
    if (floor === 25) break;
    if (floor === 20) assert.notEqual(get("rush-status").textContent, "Ready");
    assert.equal(get("clear-panel").hidden, false);
    assert.equal(get("clear-title").textContent, `Floor ${floor} cleared`);
    assert.equal(get("result-score").textContent, "");
    tick(2);
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 25`);
    click("continue-floor");
    click("continue-floor");
  }
  assert.equal(get("outcome-title").textContent, "Tower cleared");
  assert.equal(Number(get("result-score").textContent.replaceAll(",", "")), 25750);
  assert.equal(get("result-best").textContent, "25,750");
  assert.equal(storage.get(mediumBestKey), "25750");
  assert.equal(get("legacy-score-summary").hidden, false);
  assert.equal(get("result-v4-best").textContent, "24,500");
  assert.equal(get("result-twenty-floor-best").textContent, "21,000");
  assert.equal(get("result-fifteen-floor-best").textContent, "16,050");
  assert.equal(get("result-legacy-best").textContent, "11,000");
  click("replay");
  assert.equal(get("start-panel").hidden, false);
  click("start-game");
  assert.equal(get("wave-label").textContent, "Floor 1 / 25");
  assert.equal(get("outcome").hidden, true);
  assert.equal(storage.get(legacyBestKey), "11000");
  assert.equal(storage.get(fifteenFloorBestKey), "16050");
  assert.equal(storage.get(twentyFloorBestKey), "21000");
  assert.equal(storage.get(v4BestKey), "24500");
  assert.equal(storage.get(mediumBestKey), "25750");
});

test("retry keeps difficulty and Reset waits for Start with the selected difficulty", () => {
  const storage = new Map([[fifteenFloorBestKey, "15000"], ["briar-stair-tower-v2-best-hard", "17000"]]);
  const { tick, click, get, select, picture } = game({ hardSecondFloor: true, storage });
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get(mediumBestKey), "1030");
  click("retry");
  assert.equal(get("wave-label").textContent, "Floor 2 / 25");
  assert.equal(get("health-value").textContent, "12 / 12");
  tick(9, { attackHeld: true });
  assert.equal(get("score-summary").hidden, false);
  assert.equal(get("result-difficulty").textContent, "Medium");
  assert.equal(get("result-fifteen-floor-best").textContent, "15,000");
  assert.equal(storage.get(mediumBestKey), "1030");
  click("replay");
  assert.equal(get("start-panel").hidden, false);
  assert.equal(get("selected-difficulty").value, "medium");
  select("hard");
  const position = picture.player.x;
  tick(0.65, { x: 1, attackHeld: true });
  assert.equal(picture.player.x, position);
  assert.equal(get("start-panel").hidden, false);
  click("start-game");
  assert.equal(get("wave-label").textContent, "Floor 1 / 25");
  assert.equal(get("health-value").textContent, "12 / 12");
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("result-difficulty").textContent, "Hard");
  assert.equal(get("result-fifteen-floor-best").textContent, "17,000");
  assert.equal(storage.get("briar-stair-tower-v5-best-paladin-hard"), "1288");
  assert.equal(storage.get(mediumBestKey), "1030");
  assert.equal(storage.get(fifteenFloorBestKey), "15000");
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
    if (action === "reset") {
      assert.equal(get("start-panel").hidden, false);
      click("start-game");
    }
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
  assert.equal(get("wave-label").textContent, "Floor 1 / 25");
  assert.equal(document.activeElement, get("continue-floor"));
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get(mediumBestKey), "1030");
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
  const key = "briar-stair-tower-v5-best-paladin-hard";
  assert.equal(combat.storage.get(key), "1288");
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
  assert.equal(combat.get("result-score").textContent, "2,576");
  assert.equal(combat.storage.get(key), "2576");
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

test("Rush carries foes into Bellbreaker and each cast starts its own cooldown", () => {
  const { get, picture, step, tick } = game({ rushFixture(arena) {
    arena.enemyAttacks.bite.setup = 0;
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.floors[0].spawns = [{ type: "target", x: 242, y: 151 }, { type: "target", x: 265, y: 170 }];
  } });
  step({ rushPressed: true });
  tick(0.40);
  assert.equal(get("bell-status").textContent, "Ready");
  step({ bellPressed: true });
  tick(0.35);
  assert.equal(picture.numbers.filter(value => value === String(originalTower.skills.bell.damage)).length, 2);

  for (let frame = 0; frame < 600 && get("rush-status").textContent !== "Ready"; frame++) step();
  assert.equal(get("rush-status").textContent, "Ready");
  assert.notEqual(get("bell-status").textContent, "Ready");
  tick(0.5);
  assert.equal(get("bell-status").textContent, "Ready");
  step({ rushPressed: true });
  assert.notEqual(get("rush-status").textContent, "Ready");
});

test("Shield Rush only hits targets in front within its preview width and reach", () => {
  const { reach, halfWidth } = originalTower.skills.rush;
  for (const [along, across, hit] of [
    [35, halfWidth - 0.1, true],
    [35, halfWidth + 0.1, false],
    [reach - 0.1, 0, true],
    [reach + 0.1, 0, false],
    [-20, 0, false]
  ]) {
    const { picture, step, tick } = game({ rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.floors[0].spawns = [{ type: "target", x: 211 + along, y: 158 + 0.78 * across }];
    } });
    step({ rushPressed: true, rushHeld: true, rushReleased: false });
    assert.equal(picture.rushLane.length, reach);
    assert.equal(picture.rushLane.width, 2 * halfWidth);
    step({ rushReleased: true });
    tick(0.21);
    assert.equal(picture.player.attack.hit.size, Number(hit), `target at ${along}, ${across}`);
  }
});

test("touch Rush previews and casts along the aiming thumb while the player walks east", () => {
  const { picture, step, tick } = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.floors[0].spawns = [
      { type: "target", x: 247, y: 119 },
      { type: "target", x: 266, y: 158 }
    ];
  } });
  const rushAim = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };
  step({ x: 1, rushPressed: true, rushHeld: true, rushReleased: false });
  tick(0.15, { x: 1, rushHeld: true, rushAim });
  const { x, y } = picture.player;
  const angle = picture.rushLane.angle;
  assert(x > 220 && y === 158, "left thumb can still walk east");
  assert(Math.abs(angle - Math.atan2(-1 / 0.78, 1)) < 1e-9);
  step({ x: 1, rushReleased: true, rushAim });
  tick(0.21);
  assert.equal(picture.player.attack.angle, angle);
  assert(Math.abs(picture.player.x - x + picture.player.y - y) < 0.01, "Rush moves along the screen diagonal");
  assert(picture.enemies[0].x > 247);
  assert.equal(picture.enemies[1].x, 266, "movement direction does not hit the eastward decoy");
  assert.equal(picture.player.attack.hit.size, 1);
});

test("Bellbreaker damage follows the projected circle shown before and after contact", () => {
  const { reach, damage } = originalTower.skills.bell;
  const groundY = 0.78;
  const { picture, step, tick } = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.floors[0].spawns = [
      { type: "target", x: 211 + reach - 0.1, y: 158 },
      { type: "target", x: 211 - reach - 0.1, y: 158 },
      { type: "target", x: 211, y: 158 + (reach - 0.1) * groundY },
      { type: "target", x: 211, y: 158 - (reach + 0.1) * groundY }
    ];
  } });
  const ring = { x: 211, y: 158, rx: reach, ry: reach * groundY };
  step({ bellPressed: true });
  tick(0.17);
  assert.deepEqual(picture.rings, [ring]);
  assert.deepEqual(picture.numbers, []);
  tick(0.20);
  assert.deepEqual(picture.rings, [ring]);
  assert.deepEqual(picture.numbers, [String(damage), String(damage)]);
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
    step({ dodgePressed: true });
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
  assert.equal(combat.picture.rushLane.angle, Math.PI / 2);
  combat.step({ rushReleased: true });
  combat.tick(0.1);
  assert.equal(combat.picture.player.attack.angle, Math.PI / 2);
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

test("directional touch Dodge turns and dodges in the requested direction even after release", () => {
  const combat = rushEncounter("hex", 360);
  combat.step();
  combat.step({ x: 1 });
  const startX = combat.picture.player.x;
  const startY = combat.picture.player.y;
  combat.step({ dodgePressed: true, dodgeDirection: { x: 0, y: -1 } });
  combat.tick(0.17);
  assert(combat.picture.player.y < startY - 24);
  assert(Math.abs(combat.picture.player.x - startX) < 1);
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
  assert.equal(combat.get("wave-label").textContent, "Floor 6 / 25");
  assert.equal(combat.get("boss-health").max, 143);
});

test("pausing or rotating cancels a held Rush without casting on resume", () => {
  for (const action of ["pause", "rotate"]) {
    const combat = rushEncounter("hex", 360);
    const rushAim = { x: 0, y: -1 };
    combat.step({ rushPressed: true, rushHeld: true, rushReleased: false, rushAim });
    if (action === "pause") {
      combat.click("pause");
      combat.click("resume");
    } else {
      combat.rotate(true);
      combat.rotate(false);
    }
    combat.step({ rushReleased: true, rushAim });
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

test("holding forward and Attack keeps the combo on a foe or boss against the arena wall", () => {
  for (const boss of [false, true]) {
    const combat = game({ rushFixture(arena) {
      arena.enemyAttacks.wait = { ...arena.enemyAttacks.bite, setup: 0 };
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["wait"] };
      arena.floors[0].spawns = [{ type: "target", x: 428, y: 158 }];
      if (boss) arena.floors[0].phases = [{ moves: ["wait"] }];
    } });
    combat.tick(2, { x: 1 });
    combat.tick(0.65, { x: 1, attackHeld: true });
    assert.deepEqual(combat.picture.numbers, ["8", "9"], boss ? "boss" : "normal foe");
    combat.tick(0.28, { x: -1, attackHeld: true });
    assert(combat.picture.player.attack.angle === Math.PI, "the Paladin can turn away during a combo");
    assert(!combat.picture.numbers.includes("10"), "turning away does not track the previous target");
  }
});

test("the first sweep hits nearby foes and its forward diagonal edge", () => {
  for (const [x, y, hit] of [
    [224, 158, true],
    [229, 136, true],
    [224, 134, false],
    [190, 158, false]
  ]) {
    const { picture, step, tick } = game({ rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.floors[0].spawns = [{ type: "target", x, y }];
    } });
    step({ attackHeld: true });
    tick(0.2);
    assert.equal(picture.numbers.includes("8"), hit, `target at ${x}, ${y}`);
  }
});

test("Dodge uses a burst-to-settle curve, plays dodge audio, and spawns afterimages unless reduced motion is set", () => {
  const normal = rushEncounter("hex", 360);
  normal.step();
  const startX = normal.picture.player.x;
  normal.step({ dodgePressed: true, x: 1 });
  assert.ok(normal.sounds.includes("dodge"));
  assert.ok(normal.picture.player.dodge);
  normal.tick(0.08);
  const midX = normal.picture.player.x;
  const maxGhostsMid = normal.picture.ghosts.length;
  normal.tick(0.11);
  const endX = normal.picture.player.x;
  const firstHalf = midX - startX;
  const secondHalf = endX - midX;
  assert.ok(Math.abs(endX - startX - originalTower.skills.dodge.distance) < 0.05);
  assert.ok(firstHalf > secondHalf, `expected burst launch: ${firstHalf} > ${secondHalf}`);
  assert.ok(maxGhostsMid >= 2, `expected fading afterimages during dodge, saw ${maxGhostsMid}`);

  const reduced = game({ reducedMotion: true, rushFixture(arena) {
    arena.enemyTypes.opponent = { health: 9999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "opponent", x: 360, y: 158 }];
  } });
  reduced.step();
  reduced.step({ dodgePressed: true, x: 1 });
  assert.ok(reduced.sounds.includes("dodge"));
  assert.equal(reduced.picture.ghosts.length, 0);
  reduced.tick(0.08);
  assert.equal(reduced.picture.ghosts.length, 0);
});

test("a fresh Attack press at Dodge start or mid-Dodge queues one directional Dash-Attack on landing", () => {
  for (const timing of ["start", "mid"]) {
    const combat = game({ rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.enemyAttacks.bite.setup = 0;
      arena.floors[0].spawns = [{ type: "target", x: 263, y: 158 }];
    } });
    combat.step({ x: 1 });
    if (timing === "start") {
      combat.step({ dodgePressed: true, attackPressed: true, attackHeld: true });
    } else {
      combat.step({ dodgePressed: true });
      combat.tick(0.07);
      combat.step({ attackPressed: true });
    }
    assert.equal(combat.picture.player.attack, null, `${timing}: no attack during protected Dodge`);
    combat.tick(0.28);
    assert.equal(combat.picture.numbers.includes(String(originalTower.skills.dashAttack.damage)), true,
      `${timing}: dash-attack lands after Dodge`);
  }

  // Diagonal directional touch Dodge + mid-Dodge Attack hits along the diagonal.
  const diagonal = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 252, y: 124 }];
  } });
  diagonal.step();
  diagonal.step({ dodgePressed: true, dodgeDirection: { x: Math.SQRT1_2, y: -Math.SQRT1_2 } });
  diagonal.tick(0.05);
  diagonal.step({ attackPressed: true });
  diagonal.tick(0.28);
  assert.equal(diagonal.picture.numbers.includes(String(originalTower.skills.dashAttack.damage)), true);

  // Merely holding Attack through Dodge without a fresh press does NOT fire Dash-Attack.
  const heldOnly = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 263, y: 158 }];
  } });
  heldOnly.step({ x: 1 });
  heldOnly.step({ dodgePressed: true, attackHeld: true });
  heldOnly.tick(0.28);
  assert.equal(heldOnly.picture.numbers.includes(String(originalTower.skills.dashAttack.damage)), false);

  // Player is vulnerable once Dash-Attack starts after Dodge finishes.
  const vulnerable = game({ rushFixture(arena) {
    arena.enemyAttacks.hex.radius = 72;
    arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "caster", x: 264, y: 158 }];
  } });
  vulnerable.step({ x: 0.01 });
  for (let frame = 0; frame < 60 && !vulnerable.sounds.includes("lungeTell"); frame++) vulnerable.step();
  for (let frame = 0; frame < 50; frame++) vulnerable.step();
  vulnerable.step({ dodgePressed: true, attackPressed: true });
  for (let frame = 1; frame < 11; frame++) vulnerable.step();
  assert.equal(vulnerable.picture.player.attack?.kind, "dash");
  assert.equal(vulnerable.get("health-value").textContent, "100 / 100");
  vulnerable.step();
  assert.equal(vulnerable.get("health-value").textContent, "83 / 100");
});

test("Shield Rush pushes close targets ahead of the shield, holds lateral-edge targets, and stops at walls", () => {
  // Close target (along = 8 < shieldOffset = 15) is pushed cleanly ahead of the shield face.
  const close = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 219, y: 158 }];
  } });
  close.step({ rushPressed: true });
  close.tick(0.22);
  assert.ok(close.picture.enemies[0].x >= close.picture.player.x + originalTower.skills.rush.shieldOffset - 0.1,
    `close target ${close.picture.enemies[0].x} should stay ahead of shield ${close.picture.player.x + originalTower.skills.rush.shieldOffset}`);

  // Diagonal Rush retains a target right near the lateral edge of halfWidth.
  const { halfWidth } = originalTower.skills.rush;
  const edge = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    const angle = Math.atan2(-1 / 0.78, 1);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const along = 28;
    const across = halfWidth - 0.2;
    arena.floors[0].spawns = [{ type: "target", x: 211 + along * dx - across * dy, y: 158 + (along * dy + across * dx) * 0.78 }];
  } });
  const rushAim = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };
  edge.step({ rushPressed: true, rushHeld: true, rushReleased: false, rushAim });
  edge.step({ rushReleased: true, rushAim });
  edge.tick(0.14);
  assert.equal(edge.picture.player.attack.hit.size, 1);
  assert.equal(edge.picture.player.attack.pushing.size, 1);

  // Target pinned near the arena wall stops both the foe and the Paladin without clipping past the wall.
  const wall = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 425, y: 158 }];
  } });
  wall.tick(2, { x: 1 });
  wall.step({ rushPressed: true });
  wall.tick(0.24);
  assert.ok(wall.picture.enemies[0].x <= originalTower.arenaView.x + originalTower.arenaView.radiusX + 0.05);
  assert.ok(wall.picture.player.x <= wall.picture.enemies[0].x - originalTower.skills.rush.shieldOffset + 0.5);
});

test("Dodge immediately cancels basic combo swings, rise/land finisher, and Dash-Attack", () => {
  // Basic step 0 cancel avoids an incoming hex and ignores held attackHeld (no Dash-Attack).
  const step0 = game({ rushFixture(arena) {
    arena.enemyAttacks.hex.radius = 72;
    arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "caster", x: 264, y: 158 }];
  } });
  step0.step({ x: 0.01 });
  for (let frame = 0; frame < 60 && !step0.sounds.includes("lungeTell"); frame++) step0.step();
  assert.ok(step0.sounds.includes("lungeTell"));
  for (let frame = 0; frame < 55; frame++) step0.step();
  step0.step({ attackHeld: true });
  assert.ok(step0.picture.player.attack && !step0.picture.player.attack.skill);
  step0.step({ dodgePressed: true, attackHeld: true, dodgeDirection: { x: 0, y: -1 } });
  assert.equal(step0.picture.player.attack, null);
  assert.ok(step0.picture.player.dodge);
  step0.tick(0.20, { attackHeld: true });
  assert.ok(step0.sounds.includes("hex"));
  assert.equal(step0.get("health-value").textContent, "100 / 100");
  assert.equal(step0.picture.numbers.includes(String(originalTower.skills.dashAttack.damage)), false);

  // Cancel during riseStep / landStep (steps 3 and 4).
  const finisher = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 260, y: 158 }];
  } });
  for (let frame = 0; frame < 120 && finisher.picture.player.attack?.step !== 3; frame++) {
    finisher.step({ attackHeld: true });
  }
  assert.equal(finisher.picture.player.attack?.step, 3);
  finisher.step({ dodgePressed: true, attackHeld: true });
  assert.equal(finisher.picture.player.attack, null);
  assert.ok(finisher.picture.player.dodge);

  const landing = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 260, y: 158 }];
  } });
  for (let frame = 0; frame < 140 && landing.picture.player.attack?.step !== 4; frame++) {
    landing.step({ attackHeld: true });
  }
  assert.equal(landing.picture.player.attack?.step, 4);
  landing.step({ dodgePressed: true, attackHeld: true });
  assert.equal(landing.picture.player.attack, null);
  assert.ok(landing.picture.player.dodge);

  // Cancel during Dash-Attack.
  const dashCancel = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 280, y: 158 }];
  } });
  dashCancel.step({ dodgePressed: true, attackPressed: true });
  for (let frame = 0; frame < 20 && dashCancel.picture.player.attack?.kind !== "dash"; frame++) {
    dashCancel.step();
  }
  assert.equal(dashCancel.picture.player.attack?.kind, "dash");
  dashCancel.step({ dodgePressed: true, dodgeDirection: { x: 0, y: 1 } });
  assert.equal(dashCancel.picture.player.attack, null);
  assert.ok(dashCancel.picture.player.dodge);
  assert.ok(Math.abs(dashCancel.picture.player.dodge.angle - Math.PI / 2) < 1e-6);
});

test("Dodge buffers across hitPause and skills, and clears on taking damage", () => {
  // Buffer during hitPause right after a basic swing connects.
  const pauseCase = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 235, y: 158 }];
  } });
  pauseCase.step({ attackHeld: true });
  for (let frame = 0; frame < 20 && !pauseCase.picture.numbers.includes("8"); frame++) {
    pauseCase.step();
  }
  assert.ok(pauseCase.picture.numbers.includes("8"));
  const startY = pauseCase.picture.player.y;
  pauseCase.step({ dodgePressed: true, dodgeDirection: { x: 0, y: -1 } });
  pauseCase.tick(0.08);
  assert.ok(pauseCase.sounds.includes("dodge"));
  assert.ok(pauseCase.picture.player.y < startY - 5);

  // Buffer near the end of Bellbreaker: Bellbreaker still hits, then Dodge fires immediately.
  const bellCase = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 240, y: 158 }];
  } });
  bellCase.step({ bellPressed: true });
  bellCase.tick(0.42);
  assert.equal(bellCase.picture.player.attack?.skill, "bell");
  bellCase.step({ dodgePressed: true, dodgeDirection: { x: 0, y: 1 } });
  assert.equal(bellCase.picture.player.attack?.skill, "bell", "Bellbreaker is not canceled");
  bellCase.tick(0.14);
  assert.ok(bellCase.picture.numbers.includes(String(originalTower.skills.bell.damage)));
  assert.ok(bellCase.sounds.includes("dodge"));
  assert.ok(bellCase.picture.player.dodge || bellCase.picture.player.y > 165);

  // Buffer near the end of Shield Rush: Rush completes, then Dodge fires immediately.
  const rushCase = rushEncounter("hex", 360);
  rushCase.step({ rushPressed: true });
  rushCase.tick(0.16);
  assert.equal(rushCase.picture.player.attack?.skill, "rush");
  rushCase.step({ dodgePressed: true, dodgeDirection: { x: 0, y: -1 } });
  assert.equal(rushCase.picture.player.attack?.skill, "rush", "Shield Rush is not canceled");
  rushCase.tick(0.14);
  assert.ok(rushCase.sounds.includes("dodge"));
  assert.ok(rushCase.picture.player.y < 150);

  // Buffered Dodge is cleared if the player takes damage during a skill or hurt lockout.
  const hurtCase = game({ rushFixture(arena) {
    arena.enemyAttacks.hex.radius = 72;
    arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "caster", x: 264, y: 158 }];
  } });
  hurtCase.step({ x: 0.01 });
  for (let frame = 0; frame < 60 && !hurtCase.sounds.includes("lungeTell"); frame++) hurtCase.step();
  for (let frame = 0; frame < 60; frame++) hurtCase.step();
  hurtCase.step({ bellPressed: true });
  hurtCase.step({ dodgePressed: true, dodgeDirection: { x: 0, y: -1 } });
  for (let frame = 0; frame < 4 && !hurtCase.sounds.includes("hurt"); frame++) hurtCase.step();
  assert.ok(hurtCase.sounds.includes("hurt"));
  assert.equal(hurtCase.sounds.includes("dodge"), false);
  hurtCase.tick(0.35);
  assert.equal(hurtCase.sounds.includes("dodge"), false);
});

test("stale attackBuffer is cleared when Dodge starts so no swing auto-fires on landing", () => {
  const combat = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 263, y: 158 }];
  } });
  combat.step({ x: 1 });
  // Tap Attack to seed attackBuffer, then Dodge on a later frame without pressing Attack.
  combat.step({ attackPressed: true });
  combat.step({ dodgePressed: true });
  assert.ok(combat.picture.player.dodge);
  combat.tick(0.28);
  assert.equal(combat.picture.player.attack, null);
  assert.deepEqual(combat.picture.numbers, []);
});

test("zero-distance wall Dodge stays silent, emits no afterimages, and does not cancel an active swing", () => {
  const idle = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 350, y: 100 }];
  } });
  idle.tick(3, { x: 1 });
  assert.ok(idle.picture.player.x > 429.9);
  const beforeSounds = idle.sounds.filter(s => s === "dodge").length;
  idle.step({ dodgePressed: true, dodgeDirection: { x: 1, y: 0 } });
  assert.equal(idle.picture.player.dodge, null);
  assert.equal(idle.sounds.filter(s => s === "dodge").length, beforeSounds);
  assert.equal(idle.picture.ghosts.length, 0);

  // Mid-swing wall-blocked Dodge must not cancel the active swing.
  const swinging = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 350, y: 100 }];
  } });
  swinging.tick(3, { x: 1 });
  swinging.step({ attackHeld: true });
  assert.ok(swinging.picture.player.attack);
  swinging.step({ dodgePressed: true, dodgeDirection: { x: 1, y: 0 } });
  assert.ok(swinging.picture.player.attack, "wall-blocked Dodge leaves active swing running");
  assert.equal(swinging.picture.player.dodge, null);
  assert.equal(swinging.sounds.filter(s => s === "dodge").length, 0);
  assert.equal(swinging.picture.ghosts.length, 0);
});

test("close-range melee overlap and soft forward-arc targeting hit adjacent and diagonal foes", () => {
  // Close target beside the Paladin's shoulder (distance ~14.1) connects on the first swing.
  const shoulder = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 211, y: 147 }];
  } });
  shoulder.step({ x: 1, attackHeld: true });
  shoulder.tick(0.2);
  assert.equal(shoulder.picture.numbers.includes("8"), true, "shoulder-adjacent close target should be hit");

  // Diagonal forward target (~35° off-axis) is softly tracked and hit.
  const diagonalFoe = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 237, y: 140 }];
  } });
  diagonalFoe.step({ attackHeld: true });
  assert.ok(diagonalFoe.picture.player.attack.angle < -0.2 && diagonalFoe.picture.player.attack.angle > -0.82);
  diagonalFoe.tick(0.2);
  assert.equal(diagonalFoe.picture.numbers.includes("8"), true);

  // When two targets sit in the forward arc, the closer one is chosen.
  const twoFoes = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 248, y: 142 },
      { type: "target", x: 229, y: 168 }
    ];
  } });
  twoFoes.step({ attackHeld: true });
  assert.ok(twoFoes.picture.player.attack.angle > 0.2, "aims toward the closer lower target");

  // Walking diagonally swings diagonally instead of snapping to a cardinal.
  const diagWalk = game({ rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 380, y: 210 }];
  } });
  diagWalk.step({ x: Math.SQRT1_2, y: -Math.SQRT1_2 });
  diagWalk.step({ x: Math.SQRT1_2, y: -Math.SQRT1_2, attackHeld: true });
  assert.ok(Math.abs(diagWalk.picture.player.attack.angle + Math.PI / 4) < 0.05);
});

test("Wizard selection updates stats, HUD labels, separate v5 best scores, shows v4Best, and hides v3/v2/v1 records", () => {
  const storage = new Map([
    [legacyBestKey, "11000"],
    [fifteenFloorBestKey, "16050"],
    [twentyFloorBestKey, "21000"],
    [v4BestKey, "24500"],
    [v4WizardBestKey, "19800"],
    [mediumBestKey, "25750"]
  ]);
  const combat = game({ autoStart: false, storage, hardSecondFloor: true });
  assert.equal(combat.get("selected-class").value, "paladin");
  assert.equal(combat.get("rush-label").textContent, "Shield Rush");
  assert.equal(combat.get("bell-label").textContent, "Bellbreaker");

  combat.selectClass("wizard");
  assert.equal(combat.get("selected-class").value, "wizard");
  assert.equal(combat.get("health-value").textContent, "11 / 11");
  assert.equal(combat.get("rush-label").textContent, "Force Wall");
  assert.equal(combat.get("bell-label").textContent, "Starfall");

  combat.click("start-game");
  combat.step();
  // Hard second floor fixture sets base maxHealth = 12, so Wizard (0.9) has 11 HP.
  assert.equal(combat.get("health-value").textContent, "11 / 11");
  assert.equal(combat.picture.player.heroClass, "wizard");

  // Clear Floor 1 and fall on Floor 2.
  combat.tick(0.5, { attackHeld: true });
  assert.equal(combat.get("clear-panel").hidden, false);
  combat.click("continue-floor");
  combat.tick(9, { x: 0.01 });
  assert.equal(combat.get("outcome-title").textContent, "The Wizard fell");
  assert.equal(combat.get("result-class").textContent, "Wizard");
  assert.equal(combat.get("result-difficulty").textContent, "Medium");
  assert.equal(combat.storage.get("briar-stair-tower-v5-best-wizard-medium"), "1030");
  assert.equal(combat.storage.get(mediumBestKey), "25750", "Paladin best stays separate");
  // Wizard shows its own v4Best while hiding Paladin v3/v2/v1 records.
  assert.equal(combat.get("legacy-score-summary").hidden, false);
  assert.equal(combat.get("result-v4-best").textContent, "19,800");
  assert.equal(combat.get("result-twenty-floor-best").textContent, "");
  assert.equal(combat.get("result-fifteen-floor-best").textContent, "");
  assert.equal(combat.get("result-legacy-best").textContent, "");

  // Without v4WizardBestKey, legacy summary stays hidden on Wizard result screens.
  const noV4 = game({ heroClass: "wizard", hardSecondFloor: true, storage: new Map([
    [legacyBestKey, "11000"],
    [fifteenFloorBestKey, "16050"],
    [twentyFloorBestKey, "21000"],
    [v4BestKey, "24500"]
  ]) });
  noV4.tick(0.5, { attackHeld: true });
  noV4.click("continue-floor");
  noV4.tick(9, { x: 0.01 });
  assert.equal(noV4.get("legacy-score-summary").hidden, true);
  assert.equal(noV4.get("result-v4-best").textContent, "");

  // Retry restores Wizard floor entry; Reset returns to title keeping Wizard selected.
  combat.click("retry");
  assert.equal(combat.get("wave-label").textContent, "Floor 2 / 25");
  assert.equal(combat.get("health-value").textContent, "11 / 11");
  assert.equal(combat.picture.player.heroClass, "wizard");

  combat.click("reset");
  assert.equal(combat.get("start-panel").hidden, false);
  assert.equal(combat.get("selected-class").value, "wizard");

  // Standard Wizard health is 90 / 90 and Wizard runs faster than Paladin.
  const paladinWalk = game({ heroClass: "paladin", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 380, y: 158 }];
  } });
  const wizardWalk = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 380, y: 158 }];
  } });
  assert.equal(wizardWalk.get("health-value").textContent, "90 / 90");
  paladinWalk.tick(0.5, { x: 1 });
  wizardWalk.tick(0.5, { x: 1 });
  assert.ok(wizardWalk.picture.player.x > paladinWalk.picture.player.x + 2, "Wizard moves faster than Paladin");
});

test("Wizard 4-hit homing orb combo fires 7, 8, twin 6, piercing 15, curves gently forward, and interrupts bosses", () => {
  const combat = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 300, y: 158 },
      { type: "target", x: 345, y: 158 }
    ];
  } });
  const seen = [];
  for (let frame = 0; frame < 110; frame++) {
    combat.step({ attackHeld: true });
    for (const num of combat.picture.numbers) if (!seen.includes(num)) seen.push(num);
  }
  assert.deepEqual(seen, ["7", "8", "6", "15"], "4-hit ranged combo deals 7, 8, twin 6, piercing 15");
  assert.ok(combat.sounds.includes("bolt"));
  assert.ok(combat.sounds.includes("orbFinisher"));
  assert.ok(combat.sounds.includes("boltImpact"));
  // Hit 4 (orbFinisher) pierces through both lined-up targets, knocking back the rear enemy too.
  assert.ok(combat.picture.enemies[1].x > 345, "orbFinisher pierces through to rear target");

  // Gentle forward-sector homing curves toward an off-axis enemy in front while ignoring one behind.
  const homing = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 185, y: 158 },
      { type: "target", x: 315, y: 132 }
    ];
  } });
  homing.tick(0.55, { attackHeld: true });
  const rearFoe = homing.picture.enemies.find(enemy => enemy.x < 211);
  assert.equal(rearFoe.x, 185, "ignores enemy standing behind Wizard");
  assert.ok(homing.picture.numbers.includes("7"), "homing orb curves toward off-axis forward enemy");

  // Hit 4 finisher alone interrupts a charging boss from range.
  const bossFight = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].phases = [{ moves: ["keeperCharge"] }];
    arena.floors[0].spawns = [{ type: "keeper", x: 315, y: 158 }];
    arena.enemyTypes.keeper.speed = 0;
  } });
  bossFight.step({ x: 0.01 });
  bossFight.tick(0.65);
  assert.equal(bossFight.get("boss-charge").hidden, false);
  bossFight.tick(1.05, { attackHeld: true });
  assert.equal(bossFight.get("boss-charge").hidden, true);
  assert.equal(bossFight.get("boss-status").textContent, "Staggered");
});

test("Wizard Dodge has grounded pose/afterimage parity, fires homing dashBolt (10), cancels basic cast, and buffers across Starfall", () => {
  for (const timing of ["start", "mid"]) {
    const combat = game({ heroClass: "wizard", rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.enemyAttacks.bite.setup = 0;
      arena.floors[0].spawns = [{ type: "target", x: 340, y: 158 }];
    } });
    combat.step({ x: 1 });
    if (timing === "start") {
      combat.step({ dodgePressed: true, attackPressed: true, attackHeld: true });
    } else {
      combat.step({ dodgePressed: true });
      combat.tick(0.08);
      assert.ok(combat.picture.ghosts.length >= 2);
      assert.ok(combat.picture.ghosts.every(ghost => ghost.heroClass === "wizard"));
      combat.step({ attackPressed: true });
    }
    assert.equal(combat.picture.player.attack, null, `${timing}: no cast during protected Dodge`);
    combat.tick(0.55);
    assert.ok(combat.sounds.includes("dashBolt"), `${timing}: plays dashBolt`);
    assert.ok(combat.picture.numbers.includes("10"), `${timing}: dash bolt hits distant foe for 10`);
  }

  // Holding Attack without a fresh press does NOT fire Dash-Attack bolt.
  const heldOnly = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 340, y: 158 }];
  } });
  heldOnly.step({ x: 1 });
  heldOnly.step({ dodgePressed: true, attackHeld: true });
  heldOnly.tick(0.45);
  assert.equal(heldOnly.sounds.includes("dashBolt"), false);

  // Reduced motion suppresses Wizard Dodge afterimages.
  const reduced = game({ heroClass: "wizard", reducedMotion: true, rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 340, y: 158 }];
  } });
  reduced.step({ dodgePressed: true, x: 1 });
  reduced.tick(0.08);
  assert.equal(reduced.picture.ghosts.length, 0);

  // Mid-cast Dodge cancels basic Wizard cast immediately.
  const cancelCase = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 340, y: 158 }];
  } });
  cancelCase.step({ attackHeld: true });
  assert.ok(cancelCase.picture.player.attack);
  cancelCase.step({ dodgePressed: true, dodgeDirection: { x: 0, y: -1 } });
  assert.equal(cancelCase.picture.player.attack, null);
  assert.ok(cancelCase.picture.player.dodge);

  // Dodge buffers across Starfall without canceling Starfall.
  const starfallBuffer = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 265, y: 158 }];
  } });
  starfallBuffer.step({ bellPressed: true });
  starfallBuffer.tick(0.32);
  assert.equal(starfallBuffer.picture.player.attack?.skillId, "starfall");
  starfallBuffer.step({ dodgePressed: true, dodgeDirection: { x: 0, y: 1 } });
  assert.equal(starfallBuffer.picture.player.attack?.skillId, "starfall", "Starfall is not canceled");
  starfallBuffer.tick(0.45);
  assert.ok(starfallBuffer.sounds.includes("starfall"));
  assert.ok(starfallBuffer.sounds.includes("starImpact"));
  assert.ok(starfallBuffer.sounds.includes("dodge"));
});

test("Force Wall aims independently, cancels on pause/rotate, burns and slows ordinary foes only, primes Resonance, and lacks Rush i-frames", () => {
  // Hold-and-aim preview width matches wallWidth and works independently of movement.
  const preview = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 211, y: 82 },
      { type: "target", x: 320, y: 158 }
    ];
  } });
  const rushAim = { x: 0, y: -1 };
  preview.step({ x: 1, rushPressed: true, rushHeld: true, rushReleased: false, rushAim });
  assert.equal(preview.picture.rushLane.width, originalTower.skills.forceWall.wallWidth);
  preview.tick(0.15, { x: 1, rushHeld: true, rushAim });
  assert.ok(preview.picture.player.x > 220, "Wizard keeps moving east while aiming Force Wall north");
  preview.step({ x: 1, rushReleased: true, rushAim });
  preview.tick(0.20);
  assert.equal(preview.sounds.filter(s => s === "forceWall").length, 1);

  // Pausing or rotating cancels held Force Wall without deploying on resume.
  for (const action of ["pause", "rotate"]) {
    const canceled = game({ heroClass: "wizard", rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.enemyAttacks.bite.setup = 0;
      arena.floors[0].spawns = [{ type: "target", x: 320, y: 158 }];
    } });
    canceled.step({ rushPressed: true, rushHeld: true, rushReleased: false, rushAim });
    if (action === "pause") { canceled.click("pause"); canceled.click("resume"); }
    else { canceled.rotate(true); canceled.rotate(false); }
    canceled.step({ rushReleased: true, rushAim });
    canceled.tick(0.4);
    assert.equal(canceled.sounds.filter(s => s === "forceWall").length, 0, action);
    assert.equal(canceled.get("rush-status").textContent, "Ready", action);
  }

  // Multi-tick burn damage, slows ordinary enemy only, and primes Arcane Resonance.
  const makeWalkComparison = useWall => {
    const combat = game({ heroClass: "wizard", rushFixture(arena) {
      arena.enemyTypes.walker = { health: 999, speed: 60, attacks: ["bite"] };
      arena.enemyAttacks.bite.setup = 0;
      arena.floors[0].spawns = [{ type: "walker", x: 315, y: 158 }];
    } });
    if (useWall) combat.step({ rushPressed: true });
    else combat.step({ x: 0.01 });
    combat.tick(0.25);
    const startX = combat.picture.enemies[0].x;
    const slowedDuring = combat.picture.enemies[0].slowed;
    const resonantDuring = combat.picture.enemies[0].resonant;
    let tickHits = 0;
    for (let frame = 0; frame < 60; frame++) {
      combat.step();
      if (combat.picture.numbers.includes(String(originalTower.skills.forceWall.damage))) tickHits++;
    }
    const moved = Math.abs(combat.picture.enemies[0].x - startX);
    return { combat, moved, slowedDuring, resonantDuring, tickHits };
  };
  const normal = makeWalkComparison(false);
  const walled = makeWalkComparison(true);
  assert.equal(walled.slowedDuring, true, "ordinary enemy is slowed by Force Wall");
  assert.equal(walled.resonantDuring, true, "Force Wall primes Arcane Resonance");
  assert.ok(walled.moved < normal.moved * 0.7, `expected slowed (${walled.moved}) < normal (${normal.moved})`);
  assert.ok(walled.tickHits >= 2, "Force Wall deals multi-tick burn damage");

  // Boss: slow-immune, resonant, and Force Wall contributes 1 interrupt hit (needs 1 more to stagger).
  const bossCase = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].phases = [{ moves: ["keeperCharge"] }];
    arena.floors[0].spawns = [{ type: "keeper", x: 308, y: 158 }];
    arena.enemyTypes.keeper.speed = 0;
  } });
  bossCase.step({ x: 0.01 });
  bossCase.tick(0.65);
  assert.equal(bossCase.get("boss-charge").hidden, false);
  bossCase.step({ rushPressed: true });
  bossCase.tick(0.25);
  assert.equal(bossCase.picture.enemies[0].slowed, false, "boss is slow-immune");
  assert.equal(bossCase.picture.enemies[0].resonant, true, "boss is primed with Arcane Resonance");
  assert.equal(bossCase.get("boss-charge").hidden, false, "single Force Wall hit alone does not break heavy charge");
  bossCase.tick(0.55, { attackHeld: true });
  assert.equal(bossCase.get("boss-charge").hidden, true, "Force Wall + 1 basic orb breaks heavy charge");
  assert.equal(bossCase.get("boss-status").textContent, "Staggered");

  // Force Wall does NOT grant Shield Rush invincibility.
  const vulnerable = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyAttacks.hex.radius = 72;
    arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
    arena.floors[0].spawns = [{ type: "caster", x: 264, y: 158 }];
  } });
  vulnerable.step({ x: 0.01 });
  for (let frame = 0; frame < 60 && !vulnerable.sounds.includes("lungeTell"); frame++) vulnerable.step();
  for (let frame = 0; frame < 55; frame++) vulnerable.step();
  vulnerable.step({ rushPressed: true });
  for (let frame = 0; frame < 10 && !vulnerable.sounds.includes("hex"); frame++) vulnerable.step();
  assert.ok(vulnerable.sounds.includes("hex"));
  assert.equal(vulnerable.get("health-value").textContent, "73 / 90", "Wizard takes full hex damage during Force Wall");
});

test("Starfall grants 0.22s cast i-frames, auto-targets nearest enemy ahead, and shatters Force Wall for +16 synergy damage and guaranteed boss interrupt", () => {
  // Cast i-frames block damage during the first 0.22s (update 13 at 60 Hz) and resume after (update 14).
  for (const [updates, expectedHealth] of [[13, "90 / 90"], [14, "73 / 90"]]) {
    const { get, step, sounds } = game({ heroClass: "wizard", rushFixture(arena) {
      arena.enemyAttacks.hex.radius = 90;
      arena.enemyTypes.caster = { health: 999, speed: 0, attacks: ["hex"] };
      // Place caster well behind Wizard (> 62px fallback radius) so standalone Starfall targets ahead.
      arena.floors[0].spawns = [{ type: "caster", x: 135, y: 158 }];
    } });
    step({ x: 0.01 });
    for (let frame = 0; frame < 60 && !sounds.includes("lungeTell"); frame++) step();
    assert.ok(sounds.includes("lungeTell"));
    for (let frame = 0; frame < 62 - updates; frame++) step();
    step({ bellPressed: true });
    for (let frame = 1; frame < updates; frame++) step();
    assert.ok(sounds.includes("hex"));
    assert.equal(get("health-value").textContent, expectedHealth, `hex on Starfall update ${updates}`);
  }

  // Standalone Starfall auto-targets the nearest enemy ahead (not a farther one or one behind).
  const standalone = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 170, y: 158 },
      { type: "target", x: 295, y: 158 },
      { type: "target", x: 380, y: 158 }
    ];
  } });
  standalone.step({ bellPressed: true });
  standalone.tick(0.55);
  assert.equal(standalone.sounds.filter(s => s === "starImpact").length, 3, "3 meteors strike");
  assert.ok(standalone.picture.numbers.includes(String(originalTower.skills.starfall.damage)));
  const behindEnemy = standalone.picture.enemies.find(enemy => enemy.x < 211);
  const middleEnemy = standalone.picture.enemies.find(enemy => enemy.x > 211 && enemy.x < 340);
  const farEnemy = standalone.picture.enemies.find(enemy => enemy.x >= 340);
  assert.equal(behindEnemy.x, 170, "enemy behind untouched");
  assert.ok(middleEnemy.x > 295, "nearest enemy ahead struck and pushed");
  assert.equal(farEnemy.x, 380, "far enemy outside meteor radius untouched");

  // Synergy cast with active Force Wall locks onto the wall, shatters it for +16 shatterDamage, and guarantees boss interrupt.
  const synergy = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].phases = [{ moves: ["keeperCharge"] }];
    arena.floors[0].spawns = [{ type: "keeper", x: 308, y: 158 }];
    arena.enemyTypes.keeper.speed = 0;
  } });
  synergy.step({ rushPressed: true });
  synergy.tick(0.25);
  // Start a heavy charge after Force Wall already ticked once (interruptHits reset to 0 on new windup).
  synergy.tick(0.50);
  assert.equal(synergy.get("boss-charge").hidden, false);
  const hpBefore = synergy.get("boss-health").value;
  synergy.step({ bellPressed: true });
  synergy.tick(0.55);
  assert.equal(synergy.get("boss-charge").hidden, true, "Starfall + Force Wall shatter guarantees interrupt");
  assert.equal(synergy.get("boss-status").textContent, "Staggered");
  const totalDamage = hpBefore - synergy.get("boss-health").value;
  assert.ok(totalDamage >= 3 * originalTower.skills.starfall.damage + originalTower.skills.starfall.shatterDamage,
    `expected shatter bonus damage (${totalDamage} >= ${3 * 11 + 16})`);
});

test("anti-kite enemies: Briar Leaper leaps, Aegis Knight wards frontal orbs only, Gloom Stalker blinks, Prism Sniper fires beams", () => {
  // Briar Leaper executes leapSlam across range and lands near the player.
  const leaper = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "briarLeaper", x: 330, y: 158 }];
    arena.enemyTypes.briarLeaper.speed = 0;
  } });
  leaper.step({ x: 0.01 });
  leaper.tick(1.5);
  assert.ok(leaper.sounds.includes("slam"), "Briar Leaper performs leapSlam");
  assert.ok(leaper.picture.enemies[0].x < 245, "Briar Leaper landed near the player");

  // Aegis Knight wards frontal basic ranged orb damage (0.25x, plays wardBlock).
  const wardFront = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "aegisKnight", x: 310, y: 158 }];
    arena.enemyTypes.aegisKnight.speed = 0;
    arena.enemyAttacks.charge.setup = 0;
    arena.enemyAttacks.lunge.setup = 0;
  } });
  wardFront.step({ x: 0.01 });
  wardFront.tick(0.6);
  wardFront.tick(0.6, { attackHeld: true });
  assert.ok(wardFront.sounds.includes("wardBlock"), "frontal basic orb triggers wardBlock");
  assert.ok(wardFront.picture.numbers.includes("2"), "7 * 0.25 rounds to 2 dmg");

  // Flanking from behind bypasses Aegis Knight's ranged ward (attack during its west-facing charge windup).
  const flank = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "aegisKnight", x: 245, y: 185 }];
    arena.enemyTypes.aegisKnight.speed = 0;
    arena.enemyAttacks.charge.windup = 2.0;
    arena.enemyAttacks.lunge.setup = 0;
  } });
  flank.step({ x: 0.01 });
  for (let frame = 0; frame < 60 && !flank.sounds.includes("lungeTell"); frame++) flank.step();
  assert.ok(flank.sounds.includes("lungeTell"), "Knight locks facing west in charge windup");
  // Move east past the Knight above its body so no collision occurs, then fire back into its flank.
  flank.tick(0.75, { x: 1 });
  flank.step({ x: -1, y: 0.35 });
  flank.tick(0.55, { attackHeld: true });
  assert.equal(flank.sounds.includes("wardBlock"), false, "flanking behind Aegis Knight bypasses rangedWard");
  assert.ok(flank.picture.numbers.includes("7"), "rear orb deals full 7 dmg");

  // Force Wall, Starfall, and Paladin melee bypass rangedWard.
  const wallBypass = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "aegisKnight", x: 308, y: 158 }];
    arena.enemyTypes.aegisKnight.speed = 0;
    arena.enemyAttacks.charge.setup = 0;
    arena.enemyAttacks.lunge.setup = 0;
  } });
  wallBypass.step({ x: 0.01 });
  wallBypass.tick(0.6);
  wallBypass.step({ rushPressed: true });
  wallBypass.tick(0.25);
  assert.equal(wallBypass.sounds.includes("wardBlock"), false, "Force Wall bypasses rangedWard");
  assert.ok(wallBypass.picture.numbers.includes(String(originalTower.skills.forceWall.damage)));

  const starBypass = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "aegisKnight", x: 300, y: 158 }];
    arena.enemyTypes.aegisKnight.speed = 0;
    arena.enemyAttacks.charge.setup = 0;
    arena.enemyAttacks.lunge.setup = 0;
  } });
  starBypass.step({ x: 0.01 });
  starBypass.tick(0.6);
  starBypass.step({ bellPressed: true });
  starBypass.tick(0.5);
  assert.equal(starBypass.sounds.includes("wardBlock"), false, "Starfall bypasses rangedWard");
  assert.ok(starBypass.picture.numbers.includes(String(originalTower.skills.starfall.damage)));

  const paladinBypass = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "aegisKnight", x: 240, y: 158 }];
    arena.enemyTypes.aegisKnight.speed = 0;
    arena.enemyAttacks.charge.setup = 0;
    arena.enemyAttacks.lunge.setup = 0;
  } });
  paladinBypass.step({ x: 0.01 });
  paladinBypass.tick(0.6);
  paladinBypass.tick(0.25, { attackHeld: true });
  assert.equal(paladinBypass.sounds.includes("wardBlock"), false, "Paladin melee never triggers rangedWard");
  assert.ok(paladinBypass.picture.numbers.includes("4"), "Paladin melee uses frontalArmor (8 * 0.5 = 4)");

  // Gloom Stalker executes telegraphed blinkStrike beside/behind the player.
  const stalker = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "gloomStalker", x: 340, y: 158 }];
    arena.enemyTypes.gloomStalker.speed = 0;
  } });
  stalker.step({ x: 0.01 });
  stalker.tick(1.5);
  assert.ok(stalker.sounds.includes("blink"), "Gloom Stalker performs blinkStrike");
  assert.ok(stalker.picture.enemies[0].x < 250, "Gloom Stalker blinked beside/behind player");

  // Prism Sniper fires a fast long-range sniperBeam (sound: "beam").
  const sniper = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0].spawns = [{ type: "prismSniper", x: 380, y: 158 }];
    arena.enemyTypes.prismSniper.speed = 0;
  } });
  sniper.step({ x: 0.01 });
  sniper.tick(1.6);
  assert.ok(sniper.sounds.includes("beam"), "Prism Sniper fires sniperBeam");
});

test("reworked unique bosses use signature attacks and boss-exclusive phase summons", () => {
  // Floor 5 Gate Warden: wardenShockSlam + Phase 2 briarGuard summons.
  const warden = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[4]);
    arena.enemyTypes.gateWarden.health = 100;
    arena.enemyTypes.gateWarden.speed = 0;
    arena.enemyTypes.briarGuard.speed = 0;
    arena.floors[0].phases[0].moves = ["wardenShockSlam"];
    arena.floors[0].spawns = [{ type: "gateWarden", x: 270, y: 158 }];
  } });
  warden.step({ x: 0.01 });
  warden.tick(1.7);
  assert.ok(warden.sounds.includes("shockwave"), "Gate Warden triggers wardenShockSlam");
  warden.tick(0.4, { x: 1 });
  warden.step({ bellPressed: true });
  warden.tick(0.55);
  for (let i = 0; i < 12 && warden.picture.enemies.find(e => e.type === "gateWarden").bossPhase === 0; i++) {
    warden.tick(0.4, { x: 1, attackHeld: true });
  }
  assert.ok(warden.picture.enemies.some(e => e.type === "briarGuard"), "Gate Warden summons briarGuard in Phase 2");

  // Floor 10 Rootbinder: rootSnareWave (chainMark) + sporeBulb (P2) & thornLasher (P3).
  const root = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[9]);
    arena.enemyTypes.rootbinder.health = 100;
    arena.enemyTypes.rootbinder.speed = 0;
    arena.enemyTypes.sporeBulb.speed = 0;
    arena.enemyTypes.thornLasher.speed = 0;
  } });
  root.step({ x: 0.01 });
  root.tick(2.4);
  assert.ok(root.sounds.includes("hex"), "Rootbinder triggers rootSnareWave chainMark bursts");
  for (let i = 0; i < 12 && !root.picture.enemies.some(e => e.type === "sporeBulb"); i++) {
    root.tick(0.35, { attackHeld: true });
  }
  assert.ok(root.picture.enemies.some(e => e.type === "sporeBulb"), "Rootbinder summons sporeBulb in P2");
  for (let i = 0; i < 14 && !root.picture.enemies.some(e => e.type === "thornLasher"); i++) {
    root.tick(0.35, { attackHeld: true });
  }
  assert.ok(root.picture.enemies.some(e => e.type === "thornLasher"), "Rootbinder summons thornLasher in P3");

  // Floor 15 Tower Keeper: furnaceCross (crossWave) + lanternWisp & cinderHound (P2).
  const keeper = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[14]);
    arena.enemyTypes.keeper.health = 100;
    arena.enemyTypes.keeper.speed = 0;
    arena.enemyTypes.lanternWisp.speed = 0;
    arena.enemyTypes.cinderHound.speed = 0;
    arena.floors[0].phases[0].moves = ["furnaceCross"];
  } });
  keeper.step({ x: 0.01 });
  keeper.tick(1.8);
  assert.ok(keeper.sounds.includes("beam"), "Tower Keeper triggers furnaceCross");
  for (let i = 0; i < 12 && !keeper.picture.enemies.some(e => e.type === "lanternWisp"); i++) {
    keeper.tick(0.35, { attackHeld: true });
  }
  assert.ok(keeper.picture.enemies.some(e => e.type === "lanternWisp"), "Keeper summons lanternWisp in P2");
  assert.ok(keeper.picture.enemies.some(e => e.type === "cinderHound"), "Keeper summons cinderHound in P2");

  // Floor 20 Glass Sentinel: prismBlink + mirrorShard (P2).
  const sentinel = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[19]);
    arena.enemyTypes.glassSentinel.health = 100;
    arena.enemyTypes.glassSentinel.speed = 0;
    arena.enemyTypes.mirrorShard.speed = 0;
  } });
  sentinel.step({ x: 0.01 });
  sentinel.tick(1.6);
  assert.ok(sentinel.sounds.includes("blink"), "Glass Sentinel triggers prismBlink");
  for (let i = 0; i < 18 && !sentinel.picture.enemies.some(e => e.type === "mirrorShard"); i++) {
    const boss = sentinel.picture.enemies.find(e => e.type === "glassSentinel");
    const dx = Math.sign(boss.x - sentinel.picture.player.x);
    const dy = Math.sign(boss.y - sentinel.picture.player.y);
    if (dx || dy) sentinel.step({ x: dx, y: dy });
    sentinel.tick(0.35, { attackHeld: true });
  }
  assert.ok(sentinel.picture.enemies.some(e => e.type === "mirrorShard"), "Glass Sentinel summons mirrorShard in P2");
});

test("Floor 25 Ashen Regent uses ashen-belfry, triggers bellTollRing, summons choirAcolyte & belfryShade in P2, and wins on defeat", () => {
  const combat = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[24] = structuredClone(originalTower.floors[24]);
    arena.enemyTypes.ashenRegent.health = 100;
    arena.enemyTypes.ashenRegent.speed = 0;
    arena.enemyTypes.choirAcolyte.speed = 0;
    arena.enemyTypes.belfryShade.speed = 0;
    arena.enemyTypes.emberHerald.speed = 0;
  } });
  for (let floor = 0; floor < 24; floor++) {
    combat.tick(0.55, { attackHeld: true });
    combat.click("continue-floor");
  }
  combat.step({ x: 0.01 });
  assert.equal(combat.get("wave-label").textContent, "Floor 25 / 25");
  assert.equal(combat.picture.theme, "ashen-belfry");
  assert.equal(combat.get("boss-hud").hidden, false);
  assert.equal(combat.picture.enemies[0].type, "ashenRegent");

  combat.tick(1.7);
  assert.ok(combat.sounds.includes("shockwave"), "Ashen Regent triggers bellTollRing");

  // Push Ashen Regent below 66% threshold to enter phase 2 and summon choirAcolyte + belfryShade.
  for (let i = 0; i < 12 && combat.picture.enemies.find(e => e.type === "ashenRegent").bossPhase === 0; i++) {
    combat.tick(0.45, { attackHeld: true });
  }
  assert.ok(combat.picture.enemies.find(e => e.type === "ashenRegent").bossPhase >= 1);
  assert.ok(combat.picture.enemies.some(e => e.type === "choirAcolyte"));
  assert.ok(combat.picture.enemies.some(e => e.type === "belfryShade"));

  // Finish off Ashen Regent and wait for summons to retreat -> Tower cleared!
  for (let frame = 0; frame < 450 && combat.get("outcome").hidden; frame++) {
    combat.step({ attackHeld: true });
  }
  assert.equal(combat.get("outcome-title").textContent, "Tower cleared");
  assert.equal(combat.get("result-class").textContent, "Wizard");
});

test("dead-boss cleanup clears boss/summon projectiles, hazards, enemyWaves, and enemyChainMarks immediately", () => {
  // Shockwave (enemyWaves) from Gate Warden clears when boss dies during summon retreat.
  const waveCleanup = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[4]);
    arena.enemyTypes.gateWarden.health = 14;
    arena.enemyTypes.gateWarden.speed = 0;
    delete arena.enemyTypes.gateWarden.frontalArmor;
    arena.enemyTypes.briarGuard.speed = 0;
    arena.floors[0].phases = [
      { damageTaken: 1, moves: ["wardenShockSlam"] },
      { threshold: 0.8, damageTaken: 1, moves: ["wardenShockSlam"], summons: [{ type: "briarGuard", x: 360, y: 185 }] }
    ];
    arena.floors[0].spawns = [{ type: "gateWarden", x: 310, y: 158 }];
  } });
  waveCleanup.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 180 && !waveCleanup.sounds.includes("shockwave"); frame++) waveCleanup.step();
  assert.ok(waveCleanup.sounds.includes("shockwave"));
  // Kill boss while shockwave is expanding.
  waveCleanup.step({ attackPressed: true, attackHeld: true });
  waveCleanup.tick(1.0);
  assert.equal(waveCleanup.get("health-value").textContent, "90 / 90", "dead boss shockwave cannot hit player");
  assert.equal(waveCleanup.get("clear-panel").hidden, false);

  // ChainMark (enemyChainMarks) from Rootbinder clears when boss dies during summon retreat.
  const chainCleanup = game({ heroClass: "wizard", rushFixture(arena) {
    arena.floors[0] = structuredClone(originalTower.floors[9]);
    arena.enemyTypes.rootbinder.health = 14;
    arena.enemyTypes.rootbinder.speed = 0;
    arena.enemyTypes.sporeBulb.speed = 0;
    arena.enemyAttacks.sporeMend.setup = 0;
    arena.floors[0].phases = [
      { damageTaken: 1, moves: ["rootSnareWave"] },
      { threshold: 0.8, damageTaken: 1, moves: ["rootSnareWave"], summons: [{ type: "sporeBulb", x: 360, y: 185 }] }
    ];
    arena.floors[0].spawns = [{ type: "rootbinder", x: 310, y: 158 }];
  } });
  chainCleanup.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 180 && !chainCleanup.sounds.includes("hex"); frame++) chainCleanup.step();
  const hpAfterFirst = chainCleanup.get("health-value").textContent;
  chainCleanup.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 60 && !chainCleanup.get("boss-hud").hidden; frame++) chainCleanup.step();
  assert.equal(chainCleanup.get("boss-hud").hidden, true, "Rootbinder defeated");
  const hexesAtDeath = chainCleanup.sounds.filter(s => s === "hex").length;
  chainCleanup.tick(1.4);
  assert.equal(chainCleanup.sounds.filter(s => s === "hex").length, hexesAtDeath, "remaining chainMarks cleared on boss death");
  assert.equal(chainCleanup.get("health-value").textContent, hpAfterFirst);
  assert.equal(chainCleanup.get("clear-panel").hidden, false);

  // Summon hazard (ashHex from choirAcolyte) clears when boss dies.
  const hazardCleanup = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.ashenRegent.health = 14;
    arena.enemyTypes.ashenRegent.speed = 0;
    delete arena.enemyTypes.ashenRegent.frontalArmor;
    arena.enemyTypes.choirAcolyte.speed = 0;
    arena.enemyTypes.choirAcolyte.attacks = ["ashHex"];
    arena.floors[0].phases = [
      { damageTaken: 1, moves: ["ashenVolley"] },
      { threshold: 0.8, damageTaken: 1, moves: ["ashenVolley"], summons: [{ type: "choirAcolyte", x: 240, y: 112 }] }
    ];
    arena.floors[0].spawns = [{ type: "ashenRegent", x: 310, y: 158 }];
  } });
  hazardCleanup.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 240 && !hazardCleanup.sounds.includes("hex"); frame++) hazardCleanup.step();
  hazardCleanup.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 60 && !hazardCleanup.get("boss-hud").hidden; frame++) hazardCleanup.step();
  assert.equal(hazardCleanup.get("boss-hud").hidden, true, "Ashen Regent defeated");
  const hurtsAtKill = hazardCleanup.sounds.filter(s => s === "hurt").length;
  hazardCleanup.step({ x: 1 });
  hazardCleanup.tick(1.0);
  assert.equal(hazardCleanup.sounds.filter(s => s === "hurt").length, hurtsAtKill, "summon hazard cleared when boss dies");
  assert.equal(hazardCleanup.get("clear-panel").hidden, false);
});

test("point-blank wall-pinned foes are hit by Wizard bolts and Tier-5 enemies execute their attacks", () => {
  // Wall-pinned enemy right at the eastern boundary is hit by Wizard's basic bolt.
  const wallBolt = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [{ type: "target", x: 429, y: 158 }];
  } });
  wallBolt.tick(2.2, { x: 1 });
  wallBolt.step({ attackHeld: true });
  wallBolt.tick(0.25, { attackHeld: true });
  assert.ok(wallBolt.picture.numbers.includes("7"), "point-blank wall-pinned enemy takes Wizard bolt damage");

  // Ash Caster deploys ashHex hazard and Belfry Lancer executes lanceThrust.
  const tier5 = game({ heroClass: "paladin", rushFixture(arena) {
    arena.floors[0].spawns = [
      { type: "ashCaster", x: 310, y: 158 },
      { type: "belfryLancer", x: 280, y: 158 }
    ];
  } });
  tier5.step({ x: 0.01 });
  tier5.tick(2.4);
  assert.ok(tier5.sounds.includes("hex") || tier5.sounds.includes("rush"), "Tier-5 enemies fire ashHex/lanceThrust");
});

test("title class preview syncs HUD health, Wizard bolts ignore foes behind and push along flight vector, and dead boss projectiles clear", () => {
  // Title screen class switching keeps health <= maxHealth (no 100 / 90 overflow).
  const titleCheck = game({ autoStart: false });
  assert.equal(titleCheck.get("health-value").textContent, "100 / 100");
  titleCheck.selectClass("wizard");
  assert.equal(titleCheck.get("health-value").textContent, "90 / 90");
  titleCheck.selectClass("paladin");
  assert.equal(titleCheck.get("health-value").textContent, "100 / 100");

  // Wizard bolts fired East do not hit an enemy standing directly behind (even combo hit 3 at separation boundary 14px).
  const behind = game({ heroClass: "wizard", rushFixture(arena) {
    arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
    arena.enemyAttacks.bite.setup = 0;
    arena.floors[0].spawns = [
      { type: "target", x: 197.2, y: 158 },
      { type: "target", x: 270, y: 158 }
    ];
  } });
  behind.tick(0.95, { attackHeld: true });
  const rearTarget = behind.picture.enemies.find(enemy => enemy.x < 211);
  const frontTarget = behind.picture.enemies.find(enemy => enemy.x > 211);
  assert.ok(rearTarget.x <= 197.21, "enemy behind Wizard is never knocked forward by East bolts");
  assert.ok(frontTarget.x > 270, "forward target still receives the East combo bolts");

  // Wizard ranged knockback stays strictly along the bolt's flight vector and does not grow with distance.
  const measurePush = distance => {
    const combat = game({ heroClass: "wizard", rushFixture(arena) {
      arena.enemyTypes.target = { health: 999, speed: 0, attacks: ["bite"] };
      arena.enemyAttacks.bite.setup = 0;
      arena.floors[0].spawns = [{ type: "target", x: 211 + distance, y: 158 }];
    } });
    combat.tick(0.72, { attackHeld: true });
    combat.tick(1.0, { y: 1 });
    return {
      dx: combat.picture.enemies[0].x - (211 + distance),
      dy: combat.picture.enemies[0].y - 158
    };
  };
  const nearPush = measurePush(55);
  const farPush = measurePush(154);
  assert.ok(Math.abs(nearPush.dx - farPush.dx) < 0.25, `ranged push should not scale with distance: near=${nearPush.dx}, far=${farPush.dx}`);
  assert.ok(Math.abs(farPush.dy) < 0.05, `strafing after firing must not drift knockback off-axis, got dy=${farPush.dy}`);

  // When a boss dies with summons retreating, the dead boss's own in-flight projectiles clear immediately.
  const deadBossShot = game({ heroClass: "wizard", rushFixture(arena) {
    arena.playerStats.maxHealth = 15;
    arena.floors[0] = structuredClone(originalTower.floors[24]);
    arena.enemyTypes.ashenRegent.health = 12;
    arena.enemyTypes.ashenRegent.speed = 0;
    delete arena.enemyTypes.ashenRegent.frontalArmor;
    arena.enemyTypes.belfryLancer.speed = 0;
    arena.enemyAttacks.lanceThrust.setup = 0;
    arena.enemyAttacks.quickLunge.setup = 0;
    arena.floors[0].phases = [
      { damageTaken: 1, moves: ["ashenVolley"] },
      { threshold: 0.8, damageTaken: 1, moves: ["ashenVolley"], summons: [{ type: "belfryLancer", x: 350, y: 180 }] }
    ];
    arena.floors[0].spawns = [{ type: "ashenRegent", x: 310, y: 158 }];
  } });
  // Hit once to drop below 80% (spawns belfryLancer summon, leaves boss at 4 HP -> 1 bolt from death).
  deadBossShot.step({ attackPressed: true, attackHeld: true });
  for (let frame = 0; frame < 180 && !deadBossShot.sounds.includes("spit"); frame++) deadBossShot.step();
  assert.ok(deadBossShot.sounds.includes("spit"), "boss fired ashenVolley");
  assert.equal(deadBossShot.get("health-value").textContent, "14 / 14");
  // Kill boss while its volley is mid-flight (~0.44s bolt vs ~0.66s volley) and summon retreats.
  deadBossShot.step({ attackPressed: true, attackHeld: true });
  deadBossShot.tick(1.2);
  assert.equal(deadBossShot.get("health-value").textContent, "14 / 14", "dead boss volley cannot harm player during summon retreat");
  assert.equal(deadBossShot.get("clear-panel").hidden, false);
});
