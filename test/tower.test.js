import assert from "node:assert/strict";
import test from "node:test";
import { floors, enemyTypes, enemyAttacks, skills, difficulties, playerStats, floorPoints, resolveDamage, scaledEnemyHealth, arenaView } from "../src/tower.ts";

test("each of the four themes contains five valid floors ending in a phased boss", () => {
  const themes = ["moss-court", "flooded-cloister", "lantern-foundry", "glass-conservatory"];
  assert.equal(floors.length, 20);
  for (const [index, floor] of floors.entries()) {
    assert.equal(floor.theme, themes[Math.floor(index / 5)]);
    assert.equal(Boolean(floor.phases), index % 5 === 4, floor.name);
    assert(floor.timeBudget > 0 && floor.spawns.length > 0, floor.name);
    const spawns = [...floor.spawns, ...(floor.phases ?? []).flatMap(phase => phase.summons ?? [])];
    for (const { type, x, y } of spawns) {
      assert(Object.hasOwn(enemyTypes, type), type);
      assert(Math.abs((x - arenaView.x) / arenaView.radiusX) ** 3 + Math.abs((y - arenaView.y) / arenaView.radiusY) ** 3 <= 1, floor.name);
      for (const move of enemyTypes[type].attacks ?? []) assert(Object.hasOwn(enemyAttacks, move), move);
    }
    let threshold = 1;
    let damageTaken = 1;
    for (const phase of floor.phases ?? []) {
      assert(phase.damageTaken > 0 && phase.damageTaken <= damageTaken, floor.name);
      damageTaken = phase.damageTaken;
      for (const move of phase.moves) assert(Object.hasOwn(enemyAttacks, move), move);
      if (phase.threshold === undefined) continue;
      assert(phase.threshold < threshold, floor.name);
      threshold = phase.threshold;
    }
  }
  assert.deepEqual(floors.filter(floor => floor.phases).map(floor => floor.spawns[0].type),
    ["gateWarden", "rootbinder", "keeper", "glassSentinel"]);
});

test("Shield Rush and Bellbreaker share the same cooldown duration", () => {
  assert.equal(skills.rush.cooldown, skills.bell.cooldown);
});

test("every difficulty rewards speed and health while each extra clear ranks higher", () => {
  const scores = Object.keys(difficulties).map(difficulty => {
    const fastest = floorPoints(0, 20, 100, 100, difficulty);
    const slowest = floorPoints(40, 20, 0, 100, difficulty);
    for (let cleared = 1; cleared <= floors.length; cleared++) {
      assert((cleared - 1) * fastest < cleared * slowest, `${difficulty}: ${cleared} clears`);
    }
    assert(floorPoints(10, 20, 30, 100, difficulty) > slowest);
    assert(floorPoints(10, 20, 30, 100, difficulty) < fastest);
    return fastest;
  });
  assert.deepEqual(scores, [840, 1050, 1313]);
});

test("crit damage rounds and a roll at the chance boundary is normal", () => {
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.149999) }, { damage: 14, critical: true });
  assert.deepEqual({ ...resolveDamage(9, playerStats, 0.15) }, { damage: 9, critical: false });
});


test("enemy health rises with difficulty and across each five-floor tier", () => {
  for (const type of ["shade", "mender", "gateWarden"]) {
    const base = enemyTypes[type].health;
    for (const difficulty of ["easy", "medium", "hard"]) {
      const hp = floor => scaledEnemyHealth(base, difficulty, floor - 1);
      assert.equal(hp(1), hp(5));
      assert.equal(hp(6), hp(10));
      assert.equal(hp(11), hp(15));
      assert.equal(hp(16), hp(20));
      assert(hp(1) < hp(6) && hp(6) < hp(11) && hp(11) < hp(16));
    }
    assert(scaledEnemyHealth(base, "easy", 0) < scaledEnemyHealth(base, "medium", 0));
    assert(scaledEnemyHealth(base, "medium", 0) < scaledEnemyHealth(base, "hard", 0));
  }
  assert.equal(scaledEnemyHealth(enemyTypes.gateWarden.health, "hard", 4), 244);
});
