const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { createContext, runInContext } = require("node:vm");

function game({ hardSecondFloor = false, storage = new Map() } = {}) {
  const nodes = new Map();
  const document = new EventTarget();
  document.getElementById = id => {
    if (!nodes.has(id)) {
      const element = new EventTarget();
      Object.assign(element, {
        hidden: false, textContent: "", style: {}, classList: { toggle() {} }, setAttribute() {},
        focus() { document.activeElement = this; },
        getContext() { return new Proxy({}, { get: () => () => {} }); }
      });
      nodes.set(id, element);
    }
    return nodes.get(id);
  };

  let frame;
  let timestamp = 0;
  let input = {};
  const context = createContext({ document, matchMedia: () => ({ matches: false }),
    requestAnimationFrame(next) { frame = next; },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    window: {
      ArenaTerrain: { draw() {} },
      ArenaSprites: { drawPlayer() {}, drawEnemy() {}, drawSwing() {} },
      ArenaAudio: { enabled: true, ready: true, play() {} },
      ArenaInput: { create: () => ({ read: () => ({ x: 0, y: 0, ...input }), clear() { input = {}; } }) }
    }
  });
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
  load("game.js");

  const get = document.getElementById;
  function tick(seconds, actions = {}) {
    input = actions;
    for (let i = 0; i < Math.ceil(seconds * 60); i++) frame(timestamp += 1000 / 60);
    input = {};
  }
  const click = id => get(id).dispatchEvent(new Event("click"));
  return { tick, click, get, storage };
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
