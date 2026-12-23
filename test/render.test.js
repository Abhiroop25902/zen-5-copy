import assert from "node:assert/strict";
import test from "node:test";
import { enemyTypes, floors, classes } from "../src/tower.ts";

// Provide minimal Path2D and document canvas mocks so procedural Canvas 2D renderers can execute end-to-end in Node.
globalThis.Path2D ??= class Path2D {
  constructor(d = "") { this.d = d; }
  moveTo() {}
  quadraticCurveTo() {}
  lineTo() {}
  closePath() {}
};

function makeMockCtx() {
  let ops = 0;
  const checkFinite = (...nums) => {
    for (const n of nums) assert(typeof n !== "number" || Number.isFinite(n), `non-finite canvas arg: ${n}`);
  };
  const grad = { addColorStop(offset, color) { checkFinite(offset); assert.equal(typeof color, "string"); } };
  const target = {
    save() { ops++; },
    restore() { ops++; },
    translate(x, y) { checkFinite(x, y); ops++; },
    rotate(a) { checkFinite(a); ops++; },
    scale(x, y) { checkFinite(x, y); ops++; },
    beginPath() { ops++; },
    closePath() { ops++; },
    moveTo(x, y) { checkFinite(x, y); ops++; },
    lineTo(x, y) { checkFinite(x, y); ops++; },
    quadraticCurveTo(a, b, c, d) { checkFinite(a, b, c, d); ops++; },
    arc(x, y, r, s, e) { checkFinite(x, y, r, s, e); assert(r >= 0); ops++; },
    ellipse(x, y, rx, ry, rot, s, e) { checkFinite(x, y, rx, ry, rot, s, e); assert(rx >= 0 && ry >= 0); ops++; },
    fillRect(x, y, w, h) { checkFinite(x, y, w, h); ops++; },
    strokeRect(x, y, w, h) { checkFinite(x, y, w, h); ops++; },
    fill() { ops++; },
    stroke() { ops++; },
    clip() { ops++; },
    drawImage() { ops++; },
    setLineDash() { ops++; },
    createLinearGradient(a, b, c, d) { checkFinite(a, b, c, d); return grad; },
    createRadialGradient(a, b, c, d, e, f) { checkFinite(a, b, c, d, e, f); return grad; },
    get ops() { return ops; }
  };
  return target;
}

test("all 31 enemy sprites render cleanly across idle, moving, windup, strike, boss, slowed, resonant, and warded states", async () => {
  const { drawEnemy } = await import("../src/enemySprites.js");
  const allTypes = Object.keys(enemyTypes);
  assert.equal(allTypes.length, 31);
  for (const type of allTypes) {
    const ctx = makeMockCtx();
    for (const pose of [
      { angle: 0, moving: false, time: 0.5 },
      { angle: Math.PI, moving: true, walk: 3.1, time: 1.2, windup: 0.6 },
      { angle: -Math.PI / 2, moving: true, walk: 1.4, strike: 0.5, flash: 0.8 },
      { angle: Math.PI / 4, slowed: true, charging: true, bossPhase: 2 },
      { angle: 0, resonant: true, warded: true, time: 1.7 },
      { angle: 0, exposed: true, dead: 0.5 }
    ]) {
      drawEnemy(ctx, 240, 150, { type, ...pose });
    }
    assert(ctx.ops > 20, `expected draw ops for enemy "${type}", got ${ctx.ops}`);
  }
});

test("both Paladin and Wizard player sprites and swings render cleanly across all combat and dodge poses", async () => {
  const { drawPlayer, drawSwing } = await import("../src/sprites.js");
  assert.equal(classes.wizard.attacks.length, 4);
  for (const heroClass of Object.keys(classes)) {
    const ctx = makeMockCtx();
    const spec = classes[heroClass];
    drawPlayer(ctx, 211, 158, { heroClass, angle: 0, moving: true, walk: 2.5, time: 1.0 });
    drawPlayer(ctx, 211, 158, { heroClass, angle: -Math.PI / 2, dodge: { angle: -Math.PI / 2, phase: 0.35 } });
    drawPlayer(ctx, 211, 158, { heroClass, angle: Math.PI, dodge: { angle: Math.PI, phase: 0.45 }, ghost: 0.35 });
    drawPlayer(ctx, 211, 158, { heroClass, angle: 0, hurt: { angle: Math.PI, phase: 0.4 }, flash: 0.7 });
    for (let step = 0; step < spec.attacks.length; step++) {
      const attack = { step, phase: spec.attacks[step].contact, angle: 0.3, contact: spec.attacks[step].contact, ranged: Boolean(spec.attacks[step].ranged) };
      drawPlayer(ctx, 211, 158, { heroClass, angle: 0.3, attack, time: 0.8 });
      const beforeSwing = ctx.ops;
      drawSwing(ctx, 211, 158, attack);
      if (heroClass === "wizard" && step === 3) {
        assert(ctx.ops > beforeSwing, "expected draw ops for Wizard step 3 piercing shockwave crescent");
      }
    }
    const dashAttack = { kind: "dash", step: 0, phase: spec.dashAttack.contact, angle: 0, contact: spec.dashAttack.contact, ranged: Boolean(spec.dashAttack.ranged) };
    drawPlayer(ctx, 211, 158, { heroClass, angle: 0, attack: dashAttack, time: 0.9 });
    drawSwing(ctx, 211, 158, dashAttack);
    for (const [slot, skillId] of Object.entries(spec.skills)) {
      const skillAttack = { skill: slot, skillId, step: 0, phase: 0.45, angle: 0.2, contact: 0.55 };
      drawPlayer(ctx, 211, 158, { heroClass, angle: 0.2, attack: skillAttack, time: 1.1 });
      drawSwing(ctx, 211, 158, skillAttack);
    }
    assert(ctx.ops > 50, `expected draw ops for ${heroClass}, got ${ctx.ops}`);
  }
});

test("all five arena terrain themes render cleanly with no non-finite coordinates", async () => {
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, "canvas");
      const mockCtx = makeMockCtx();
      return { width: 0, height: 0, getContext: () => mockCtx };
    }
  };
  try {
    const terrain = await import("../src/terrain.js");
    const uniqueThemes = [...new Set(floors.map(floor => floor.theme))];
    assert.equal(uniqueThemes.length, 5);
    for (const theme of uniqueThemes) {
      const ctx = makeMockCtx();
      terrain.draw(ctx, 2.5, theme);
      assert(ctx.ops >= 1, `expected draw ops for theme "${theme}"`);
    }
  } finally {
    globalThis.document = previousDocument;
  }
});
