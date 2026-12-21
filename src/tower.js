(() => {
  "use strict";

  const enemyTypes = {
    shade: { label: "Shade", health: 30, speed: 38, attacks: ["bite", "lunge"] },
    runner: { label: "Runner", health: 34, speed: 57, attacks: ["lunge"] },
    spitter: { label: "Spitter", health: 38, speed: 43, attacks: ["spit"] },
    warden: { label: "Warden", health: 125, speed: 34, attacks: ["charge"], frontalArmor: 0.48 },
    hexer: { label: "Hexer", health: 64, speed: 33, attacks: ["hex"] },
    keeper: { label: "Tower Keeper", health: 235, speed: 39, attacks: ["charge", "hex"], frontalArmor: 0.65 }
  };

  const spawn = (type, x, y) => ({ type, x, y });
  const floors = [
    { name: "Shades", timeBudget: 20, spawns: [spawn("shade", 308, 149), spawn("shade", 232, 104)] },
    { name: "Runners", timeBudget: 26, spawns: [spawn("runner", 147, 116), spawn("runner", 328, 124), spawn("runner", 297, 198)] },
    { name: "Spitters", timeBudget: 28, spawns: [spawn("spitter", 172, 97), spawn("spitter", 340, 176)] },
    { name: "Crossfire", timeBudget: 32, spawns: [spawn("shade", 139, 132), spawn("shade", 323, 109), spawn("spitter", 346, 193)] },
    { name: "Warden", timeBudget: 35, spawns: [spawn("warden", 310, 121)] },
    { name: "The Hunt", timeBudget: 38, spawns: [spawn("runner", 162, 112), spawn("runner", 320, 191), spawn("spitter", 291, 101), spawn("spitter", 120, 181)] },
    { name: "Hexers", timeBudget: 40, spawns: [spawn("hexer", 174, 104), spawn("hexer", 325, 176)] },
    { name: "The Retinue", timeBudget: 43, spawns: [spawn("warden", 315, 118), spawn("runner", 149, 123), spawn("runner", 318, 196)] },
    { name: "The Trap", timeBudget: 46, spawns: [spawn("hexer", 306, 104), spawn("spitter", 149, 105), spawn("spitter", 334, 186)] },
    { name: "Tower Keeper", timeBudget: 55, spawns: [spawn("keeper", 315, 126)] }
  ];

  const skills = {
    rush: { label: "Shield Rush", cooldown: 4.5, damage: 16, reach: 62, duration: 0.24, push: 115, stagger: 0.25 },
    bell: { label: "Bellbreaker", cooldown: 7.5, damage: 28, reach: 53, duration: 0.50, push: 88, stagger: 0.45 }
  };

  const playerStats = { maxHealth: 100, critChance: 0.15, critMultiplier: 1.5 };
  const clamp = value => Math.min(1, Math.max(0, value));

  function floorPoints(elapsedSeconds, budgetSeconds, health, maxHealth) {
    const speed = Math.round(60 * clamp(1 - elapsedSeconds / budgetSeconds));
    const healthBonus = Math.round(40 * clamp(health / maxHealth));
    return 1000 + speed + healthBonus;
  }

  function resolveDamage(base, stats, roll) {
    const critical = roll < stats.critChance;
    const damage = Math.max(1, Math.round(base * (critical ? stats.critMultiplier : 1)));
    return { damage, critical };
  }

  window.ArenaTower = { floors, enemyTypes, skills, playerStats, floorPoints, resolveDamage };
})();
