const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../src/tower.js"), "utf8"), { window });
const { floors, enemyTypes, skills, playerStats, floorPoints, resolveDamage } = window.ArenaTower;

test("all 10 floors spawn known enemy types in the arena", () => {
  assert.equal(floors.length, 10);
  for (const floor of floors) {
    assert(floor.timeBudget > 0 && floor.spawns.length > 0, floor.name);
    for (const { type, x, y } of floor.spawns) {
      assert(Object.hasOwn(enemyTypes, type), type);
      assert(Math.abs((x - 240) / 175) ** 3 + Math.abs((y - 147) / 87) ** 3 <= 1, floor.name);
    }
  }
  assert.equal(floors.at(-1).spawns[0].type, "keeper");
  assert(skills.rush.cooldown < skills.bell.cooldown);
});

test("score rewards speed and health without outweighing another clear", () => {
  const fastest = floorPoints(0, 20, 100, 100);
  const slowest = floorPoints(40, 20, 0, 100);
  assert.equal(fastest, 1100);
  assert.equal(slowest, 1000);
  assert.equal(floorPoints(10, 20, 30, 100), 1042);
  assert(9 * fastest < 10 * slowest);
});

test("crit damage rounds and a roll at the chance boundary is normal", () => {
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.149999) }, { damage: 14, critical: true });
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.15) }, { damage: 9, critical: false });
});
