const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { createContext, runInContext } = require("node:vm");

function game({ hardSecondFloor = false, storage = new Map(), rushFixture, startsInPortrait = false } = {}) {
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
        getContext() { return new Proxy({}, { get: () => () => {} }); }
      });
      nodes.set(id, element);
    }
    return nodes.get(id);
  };

  let frame;
  let timestamp = 0;
  let input = {};
  const sounds = [];
  const context = createContext({ document,
    matchMedia: query => query === "(orientation: portrait)" ? portrait : { matches: false },
    requestAnimationFrame(next) { frame = next; },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    window: {
      ArenaTerrain: { draw() {} },
      ArenaSprites: { drawPlayer() {}, drawEnemy() {}, drawSwing() {} },
      ArenaAudio: { enabled: true, ready: true, play(sound) { sounds.push(sound); } },
      ArenaInput: { create: () => ({ read: () => ({ x: 0, y: 0, ...input }), clear() { input = {}; } }) }
    }
  });
  runInContext("Math.random = () => 0.5", context);
  const load = script => runInContext(readFileSync(join(__dirname, "../src", script), "utf8"), context);
  load("tower.js");
  const arena = context.window.ArenaTower;
  // Small fixtures keep the full run state machine test independent of combat balance.
  arena.enemyTypes.dummy = { health: 1, speed: 0, attacks: ["bite"] };
  arena.enemyTypes.wall = { health: 9999, speed: 95, attacks: ["bite"] };
  arena.floors.forEach((floor, index) => {
    floor.timeBudget = 60;
    floor.spawns = [{ type: hardSecondFloor && index === 1 ? "wall" : "dummy", x: 232, y: 158 }];
  });
  if (hardSecondFloor) arena.playerStats.maxHealth = 12;
  rushFixture?.(arena);
  load("game.js");

  const get = document.getElementById;
  function step(actions = {}, milliseconds = 1000 / 60) {
    input = actions;
    frame(timestamp += milliseconds);
    input = {};
  }
  function tick(seconds, actions = {}) {
    input = actions;
    for (let i = 0; i < Math.ceil(seconds * 60); i++) frame(timestamp += 1000 / 60);
    input = {};
  }
  const click = id => get(id).dispatchEvent(new Event("click"));
  function rotate(matches) {
    portrait.matches = matches;
    portrait.dispatchEvent(new Event("change"));
  }
  return { step, tick, click, get, storage, sounds, rotate, document };
}

test("the tower waits for Continue, reveals score only on victory and keeps the best on replay", () => {
  const { tick, click, get, storage } = game();
  for (let floor = 1; floor <= 10; floor++) {
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 10`);
    assert.equal(get("outcome").hidden, true);
    tick(0.65, { attackHeld: true });
    if (floor === 10) break;
    assert.equal(get("clear-panel").hidden, false);
    assert.equal(get("clear-title").textContent, `Floor ${floor} cleared`);
    assert.equal(get("result-score").textContent, "");
    tick(2);
    assert.equal(get("wave-label").textContent, `Floor ${floor} / 10`);
    click("continue-floor");
    click("continue-floor");
  }
  assert.equal(get("outcome-title").textContent, "Tower cleared");
  assert.equal(Number(get("result-score").textContent.replaceAll(",", "")), 11000);
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "11000");
  click("replay");
  assert.equal(get("wave-label").textContent, "Floor 1 / 10");
  assert.equal(get("outcome").hidden, true);
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "11000");
});

test("defeat banks cleared floors, retry restores floor-entry health, and reset starts a scored run", () => {
  const { tick, click, get, storage } = game({ hardSecondFloor: true });
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "1100");
  click("retry");
  assert.equal(get("wave-label").textContent, "Floor 2 / 10 · Practice");
  assert.equal(get("health-value").textContent, "12 / 12");
  tick(9, { attackHeld: true });
  assert.equal(get("score-summary").hidden, true);
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "1100");
  click("replay");
  assert.equal(get("wave-label").textContent, "Floor 1 / 10");
  assert.equal(get("health-value").textContent, "12 / 12");
  storage.set("moss-and-mace-tower-v1-best", "2000");
  tick(0.65, { attackHeld: true });
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "2000");
});

function rushEncounter(attack, x = 260) {
  return game({ rushFixture(arena) {
    arena.enemyTypes.opponent = { health: 9999, speed: 0, attacks: [attack] };
    arena.floors[0].spawns = [{ type: "opponent", x, y: 158 }];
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
    const { get, sounds, step, tick } = rushEncounter("hex", 170);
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
  assert.equal(get("wave-label").textContent, "Floor 1 / 10");
  assert.equal(document.activeElement, get("continue-floor"));
  click("continue-floor");
  tick(9, { attackHeld: true });
  assert.equal(get("outcome-title").textContent, "The Paladin fell");
  assert.equal(storage.get("moss-and-mace-tower-v1-best"), "1100");
});
