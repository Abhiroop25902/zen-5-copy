const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/tower.js"), "utf8"), { window });
const { floors, enemyTypes, enemyAttacks, skills, difficulties, playerStats, floorPoints, resolveDamage } = window.ArenaTower;

test("each of the three themes contains five valid floors ending in a phased boss", () => {
  const themes = ["moss-court", "flooded-cloister", "lantern-foundry"];
  assert.equal(floors.length, 15);
  for (const [index, floor] of floors.entries()) {
    assert.equal(floor.theme, themes[Math.floor(index / 5)]);
    assert.equal(Boolean(floor.phases), index % 5 === 4, floor.name);
    assert(floor.timeBudget > 0 && floor.spawns.length > 0, floor.name);
    const spawns = [...floor.spawns, ...(floor.phases ?? []).flatMap(phase => phase.summons ?? [])];
    for (const { type, x, y } of spawns) {
      assert(Object.hasOwn(enemyTypes, type), type);
      assert(Math.abs((x - 240) / 175) ** 3 + Math.abs((y - 147) / 87) ** 3 <= 1, floor.name);
      for (const move of enemyTypes[type].attacks ?? []) assert(Object.hasOwn(enemyAttacks, move), move);
    }
    let threshold = 1;
    for (const phase of floor.phases ?? []) {
      for (const move of phase.moves) assert(Object.hasOwn(enemyAttacks, move), move);
      if (phase.threshold === undefined) continue;
      assert(phase.threshold < threshold, floor.name);
      threshold = phase.threshold;
    }
  }
  assert.deepEqual([floors[4], floors[9], floors[14]].map(floor => floor.spawns[0].type),
    ["gateWarden", "rootbinder", "keeper"]);
  assert(skills.rush.cooldown < skills.bell.cooldown);
});

test("every difficulty rewards speed and health without outweighing a fifteenth clear", () => {
  const scores = Object.keys(difficulties).map(difficulty => {
    const fastest = floorPoints(0, 20, 100, 100, difficulty);
    const slowest = floorPoints(40, 20, 0, 100, difficulty);
    assert(14 * fastest < 15 * slowest);
    assert(floorPoints(10, 20, 30, 100, difficulty) > slowest);
    assert(floorPoints(10, 20, 30, 100, difficulty) < fastest);
    return fastest;
  });
  assert.deepEqual(scores, [856, 1070, 1338]);
});

test("crit damage rounds and a roll at the chance boundary is normal", () => {
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.149999) }, { damage: 14, critical: true });
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.15) }, { damage: 9, critical: false });
});
