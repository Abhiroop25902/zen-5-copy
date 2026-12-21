(() => {
  "use strict";

  const canvas = document.getElementById("arena");
  const ctx = canvas.getContext("2d", { alpha: false });
  const { drawPlayer, drawEnemy, drawSwing } = window.ArenaSprites;
  const { floors, enemyTypes, skills, playerStats, floorPoints, resolveDamage } = window.ArenaTower;
  const terrain = window.ArenaTerrain;
  const arenaAudio = window.ArenaAudio;
  ctx.scale(canvas.width / 480, canvas.height / 270);
  const get = id => document.getElementById(id);

  const healthValue = get("health-value");
  const healthMeter = get("health-meter");
  const healthFill = get("health-fill");
  const floorLabel = get("wave-label");
  const floorNotice = get("wave-notice");
  const enemyCount = get("enemy-count");
  const outcome = get("outcome");
  const clearPanel = get("clear-panel");
  const continueButton = get("continue-floor");
  const retryButton = get("retry");
  const replayButton = get("replay");
  const playfield = get("playfield");
  const screen = get("screen");
  const rotatePrompt = get("rotate-prompt");
  const fullscreen = get("fullscreen");
  const sound = get("sound");
  const audioUnlock = get("audio-unlock");
  const portrait = matchMedia("(orientation: portrait)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const primaryTouch = matchMedia("(pointer: coarse)");
  const combatLabels = { attack: "Attack", rush: "Shield Rush", bell: "Bellbreaker" };
  const inputHints = {
    keyboard: { move: "Move with WASD or the arrow keys.", attack: "J / Space", rush: "Q", bell: "E" },
    touch: { move: "Touch and drag on the left side to move.", attack: "", rush: "", bell: "" },
    gamepad: { move: "Move with the left stick or directional pad.", attack: "South", rush: "West", bell: "North" }
  };
  const view = { x: 240, y: 147, radiusX: 175, radiusY: 87 };
  const groundY = 0.78;
  const playerSpeed = 101;
  const riseStep = 3;
  const landStep = 4;
  const clearHeal = 18;
  const bestScoreKey = "moss-and-mace-tower-v1-best";
  const attacks = [
    { duration: 0.29, contact: 0.36, wind: 0.20, range: 33, halfAngle: 0.83, damage: 8,
      push: 46, advance: 6, pause: 0.028, sound: "sweep", impact: "impact" },
    { duration: 0.33, contact: 0.36, wind: 0.22, range: 34, halfAngle: 0.90, damage: 9,
      push: 48, advance: 6, pause: 0.028, sound: "reverse", impact: "impact" },
    { duration: 0.33, contact: 0.36, wind: 0.22, range: 35, halfAngle: 0.81, damage: 10,
      push: 44, advance: 7, pause: 0.028, sound: "drive", impact: "impact" },
    { duration: 0.21, contact: 0.42, wind: 0.15, range: 37, halfAngle: 0.98, damage: 16,
      push: 37, advance: 5, pause: 0.040, sound: "rise", impact: "riseImpact" },
    { duration: 0.35, contact: 0.16, wind: 0.02, range: 42, halfAngle: 1.22, damage: 22,
      push: 104, advance: 6, pause: 0.054, sound: "downstroke", impact: "slam" }
  ];
  const enemyAttacks = {
    bite: { setup: 20, reach: 25, halfAngle: 0.94, windup: 0.32, recovery: 0.72,
      leap: 24, damage: 10, tell: "shadeTell", sound: "bite" },
    lunge: { setup: 29, reach: 39, halfAngle: 0.52, windup: 0.55, recovery: 0.97,
      leap: 82, damage: 14, tell: "lungeTell", sound: "lunge" },
    spit: { setup: 128, reach: 150, lane: 8, windup: 0.72, recovery: 1.52,
      keepAway: 58, damage: 11, tell: "shadeTell", sound: "spit" },
    charge: { setup: 80, reach: 92, lane: 14, windup: 0.86, recovery: 1.55,
      damage: 19, tell: "lungeTell", sound: "rush" },
    hex: { setup: 160, radius: 23, windup: 1.02, recovery: 1.84,
      keepAway: 65, damage: 17, tell: "lungeTell", sound: "hex" }
  };
  const skillAttacks = {
    rush: { ...skills.rush, step: 0, wind: 0.12, contact: 0.69, advance: skills.rush.reach - 15,
      pause: 0.038, sound: "rush", impact: "riseImpact" },
    bell: { ...skills.bell, step: 2, wind: 0.24, contact: 0.57, advance: 0,
      pause: 0.060, sound: "drive", impact: "bell" }
  };
  const approaches = [0, 0, -0.95, 0.95, -1.65, 1.65];
  const hurtDuration = 0.29;
  const enemyStrikeDuration = 0.18;
  let run, player, enemies, projectiles, rings, particles, numbers, engaged;
  let time, announcement, hitPause, shake, attackBuffer, lastTimestamp;
  let randomSeed;
  let landscapeFocus;
  let controllerNeedsAudio = false;
  let bestScore = 0;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Combat owns its random stream so drawing extra sparks cannot affect a hit or a retry.
  function combatRandom() {
    randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0;
    return randomSeed / 0x100000000;
  }

  const randomBetween = (min, max) => min + combatRandom() * (max - min);

  function constrain(actor) {
    const x = (actor.x - view.x) / view.radiusX;
    const y = (actor.y - view.y) / view.radiusY;
    const boundary = Math.cbrt(Math.abs(x) ** 3 + Math.abs(y) ** 3);
    if (boundary > 1) {
      actor.x = view.x + (actor.x - view.x) / boundary;
      actor.y = view.y + (actor.y - view.y) / boundary;
    }
  }

  function spawnEnemies() {
    enemies = floors[run.floor].spawns.map(({ type, x, y }, i) => {
      const { health, speed, attacks: moves, frontalArmor } = enemyTypes[type];
      return {
        type, x, y, health, maxHealth: health, speed: speed * randomBetween(0.94, 1.06), moves, frontalArmor,
        angle: Math.atan2((player.y - y) / groundY, player.x - x), variant: (i + run.floor) % 3,
        walk: 0, moving: false, windup: 0, strike: 0, stun: 0, flash: 0, vx: 0, vy: 0, dead: 0,
        cooldown: 0.48 + i * 0.24, moveIndex: 0, attackType: moves[0],
        decision: randomBetween(0.16, 0.40), approach: 0
      };
    });
  }

  function enterFloor(entry) {
    input.clear();
    run.entry = { ...entry, cooldowns: { ...entry.cooldowns } };
    randomSeed = entry.seed;
    player = {
      x: 211, y: 158, health: entry.health, cooldowns: { ...entry.cooldowns },
      angle: 0, walkAngle: 0, horizontal: true, walk: 0, moving: false, speed: 0,
      attack: null, previousStep: -1, comboWindow: 0, flash: 0, immune: 0, hurt: null
    };
    run.mode = "play";
    run.elapsed = 0;
    engaged = false;
    time = announcement = hitPause = shake = attackBuffer = 0;
    lastTimestamp = undefined;
    projectiles = [];
    rings = [];
    particles = [];
    numbers = [];
    floorNotice.hidden = clearPanel.hidden = outcome.hidden = true;
    spawnEnemies();
    updateHud();
    updateCooldowns();
  }

  function reset() {
    run = { floor: 0, score: 0, practice: false };
    enterFloor({ health: playerStats.maxHealth, cooldowns: { rush: 0, bell: 0 }, seed: Math.random() * 0x100000000 >>> 0 });
  }

  function updateHud() {
    healthValue.textContent = player.health + " / " + playerStats.maxHealth;
    healthMeter.setAttribute("aria-valuenow", player.health);
    const healthPercent = 100 * player.health / playerStats.maxHealth;
    healthMeter.classList.toggle("low", healthPercent <= 30);
    healthFill.style.width = healthPercent + "%";
    const left = enemies.filter(enemy => enemy.health > 0).length;
    floorLabel.textContent = `Floor ${run.floor + 1} / ${floors.length}${run.practice ? " · Practice" : ""}`;
    enemyCount.textContent = left === 1 ? "1 foe remaining" : left + " foes remaining";
  }

  function updateCooldowns() {
    for (const skill of ["rush", "bell"]) {
      const remaining = player.cooldowns[skill];
      const status = get(skill + "-status");
      const text = remaining > 0 ? Math.ceil(remaining) + "s" : "Ready";
      if (status.textContent !== text) status.textContent = text;
      const button = get("touch-" + skill);
      button.style.setProperty("--cooldown-progress", remaining / skillAttacks[skill].cooldown);
      button.classList.toggle("cooldown", remaining > 0);
    }
  }

  function updateInputHints(mode) {
    const activeMode = mode ?? (primaryTouch.matches ? "touch" : "keyboard");
    const hints = inputHints[activeMode];
    const actionHints = [];
    for (const [action, name] of Object.entries(combatLabels)) {
      const binding = hints[action];
      const label = binding ? `${name} (${binding})` : name;
      get(action + "-binding").textContent = binding;
      get("touch-" + action).title = label;
      actionHints.push(label);
    }
    canvas.setAttribute("aria-label", `Tower arena. ${hints.move} ${actionHints.join(". ")}.`);
    sound.title = activeMode === "keyboard" ? "Toggle sound (M)" : "Toggle sound";
    get("reset").title = activeMode === "keyboard" ? "Reset to Floor 1 (R)" : "Reset to Floor 1";
  }

  function announce(message, duration) {
    announcement = duration;
    floorNotice.textContent = message;
    floorNotice.hidden = false;
  }

  function stopCombat() {
    input.clear();
    attackBuffer = 0;
    player.moving = false;
    player.attack = null;
    projectiles = [];
    floorNotice.hidden = true;
  }

  function finish(won) {
    run.mode = won ? "won" : "lost";
    stopCombat();
    try {
      const stored = Number(localStorage.getItem(bestScoreKey));
      if (Number.isSafeInteger(stored)) bestScore = Math.max(bestScore, stored);
    } catch {
      // The current session still keeps its best score.
    }
    const newBest = !run.practice && run.score > bestScore;
    if (newBest) {
      bestScore = run.score;
      try {
        localStorage.setItem(bestScoreKey, String(bestScore));
      } catch {
        // Keep the best in memory when storage is unavailable.
      }
    }
    get("outcome-title").textContent = won ? "Tower cleared" : "The Paladin fell";
    get("outcome-copy").textContent = run.practice ? `Practice · Floor ${run.floor + 1}`
      : `${won ? "10 floors cleared" : `Defeated on Floor ${run.floor + 1}`}${newBest ? " · New personal best" : ""}`;
    get("score-summary").hidden = run.practice;
    get("result-score").textContent = run.score.toLocaleString();
    get("result-best").textContent = bestScore.toLocaleString();
    retryButton.hidden = won;
    retryButton.textContent = `Retry Floor ${run.floor + 1} · Practice`;
    outcome.hidden = false;
    (won ? replayButton : retryButton).focus({ preventScroll: true });
    updateHud();
  }

  function clearFloor() {
    if (!run.practice) run.score += floorPoints(run.elapsed, floors[run.floor].timeBudget, player.health, playerStats.maxHealth);
    arenaAudio.play("wave");
    if (run.floor === floors.length - 1) {
      finish(true);
      return;
    }
    run.mode = "clear";
    stopCombat();
    const healed = Math.min(clearHeal, playerStats.maxHealth - player.health);
    player.health += healed;
    get("clear-title").textContent = `Floor ${run.floor + 1} cleared`;
    get("clear-copy").textContent = healed ? `+${healed} health` : "Full health";
    clearPanel.hidden = false;
    continueButton.focus({ preventScroll: true });
    updateHud();
  }

  function advanceFloor() {
    if (portrait.matches || run.mode !== "clear") return;
    run.floor++;
    enterFloor({ health: player.health, cooldowns: player.cooldowns, seed: randomSeed });
    announce(floors[run.floor].name, 1.25);
    canvas.focus({ preventScroll: true });
  }

  function retryFloor() {
    if (portrait.matches || run.mode !== "lost") return;
    run.practice = true;
    enterFloor(run.entry);
    canvas.focus({ preventScroll: true });
  }

  function updateSound() {
    sound.setAttribute("aria-pressed", String(arenaAudio.enabled));
    get("sound-label").textContent = arenaAudio.enabled ? "Sound on" : "Sound off";
    audioUnlock.hidden = !controllerNeedsAudio || !arenaAudio.enabled || arenaAudio.ready;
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
      shade: ["#989a8b", "#686977", "#444152"]
    };
    const colors = palettes[kind];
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

  function damageNumber(actor, damage, kind) {
    const value = kind === "crit" ? `CRIT ${damage}` : String(damage);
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

  function inLane(origin, target, angle, reach, halfWidth) {
    const x = target.x - origin.x;
    const y = (target.y - origin.y) / groundY;
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const across = y * Math.cos(angle) - x * Math.sin(angle);
    return along >= -halfWidth && along <= reach && Math.abs(across) <= halfWidth;
  }

  function strike(attack) {
    const spec = attack.skill ? skillAttacks[attack.skill] : attacks[attack.step];
    const finisher = !!attack.skill || attack.step >= riseStep;
    const landing = attack.step === landStep;
    const bell = attack.skill === "bell";
    const rush = attack.skill === "rush";
    const rushReach = rush ? distanceBetween(attack.origin, player) + 15 : 0;
    if (bell) {
      rings.push({ x: player.x, y: player.y, radius: spec.reach, age: 0, duration: 0.30, color: "#e5e8a6" });
      arenaAudio.play(spec.impact);
    }
    let hit = false;
    let defeated = false;

    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;
      const inside = bell ? distanceBetween(player, enemy) <= spec.reach
        : rush ? inLane(attack.origin, enemy, attack.angle, rushReach, 16)
        : inCone(player, enemy, attack.angle, spec.range + 4, spec.halfAngle);
      if (!inside) continue;
      const armored = enemy.frontalArmor && (enemy.windup > 0 || enemy.cooldown === 0)
        && inCone(enemy, player, enemy.angle, 70, 0.92);
      const { damage, critical } = resolveDamage(spec.damage * (armored ? enemy.frontalArmor : 1), playerStats, combatRandom());
      enemy.health = Math.max(0, enemy.health - damage);
      enemy.flash = 0.115;
      enemy.stun = spec.stagger ?? (landing ? 0.31 : finisher ? 0.26 : 0.21);
      const angle = bell ? Math.atan2((enemy.y - player.y) / groundY, enemy.x - player.x) : attack.angle;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      if (armored && enemy.windup > 0 && !bell && enemy.health > 0) {
        enemy.stun = 0;
      } else {
        enemy.vx = dx * spec.push + (enemy.x - player.x) * 0.65;
        enemy.vy = dy * spec.push * groundY + (enemy.y - player.y) * 0.65;
        enemy.windup = 0;
        enemy.charge = null;
        enemy.cooldown = Math.max(enemy.cooldown, 0.24);
      }
      const hitStyle = critical ? "crit" : finisher ? "heavy" : "hit";
      const sparkHeight = attack.step === riseStep ? 19 : 12;
      spawnSparks(enemy.x - dx * 4, enemy.y - sparkHeight - dy * 4, angle, finisher ? 19 : 11, hitStyle);
      damageNumber(enemy, damage, hitStyle);
      if (enemy.health === 0) {
        enemy.dead = 0.001;
        spawnSparks(enemy.x, enemy.y - 13, angle, 8, "shade");
        defeated = true;
      }
      hit = true;
    }
    if (hit) {
      hitPause = spec.pause;
      shake = landing || bell ? 0.16 : finisher ? 0.10 : 0.067;
      if (!bell) arenaAudio.play(spec.impact);
      if (defeated) arenaAudio.play("shadeFall");
      updateHud();
    }
  }

  function attackPose(step, angle) {
    return { step, angle, elapsed: 0, phase: 0, contact: attacks[step].contact };
  }

  function startAttack() {
    const attackStep = player.comboWindow > 0 && player.previousStep < riseStep
      ? player.previousStep + 1 : 0;
    const dx = Math.cos(player.angle);
    const dy = Math.sin(player.angle);
    const angle = player.horizontal ? (dx < 0 ? Math.PI : 0) : (dy < 0 ? -Math.PI / 2 : Math.PI / 2);
    player.attack = attackPose(attackStep, angle);
    player.comboWindow = 0;
    attackBuffer = 0;
  }

  function startSkill(skill) {
    const spec = skillAttacks[skill];
    player.attack = { skill, step: spec.step, angle: player.angle, elapsed: 0, phase: 0, contact: spec.contact,
      origin: { x: player.x, y: player.y } };
    player.cooldowns[skill] = spec.cooldown;
    player.previousStep = -1;
    player.comboWindow = attackBuffer = 0;
  }

  function updatePlayer(dt, actions) {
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
      return;
    }

    if (!player.attack && player.speed > 0) {
      player.angle = Math.atan2(dy, dx);
      const difference = player.angle - player.walkAngle;
      const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
      if (Math.abs(turn) > Math.PI / 8 + 0.06) player.walkAngle = Math.round(player.angle / (Math.PI / 4)) * Math.PI / 4;
      if (Math.abs(Math.abs(dx) - Math.abs(dy)) > player.speed * 0.12) player.horizontal = Math.abs(dx) > Math.abs(dy);
    }
    if (!player.attack) {
      if (actions.rushPressed && player.cooldowns.rush === 0) startSkill("rush");
      else if (actions.bellPressed && player.cooldowns.bell === 0) startSkill("bell");
      else if (attackBuffer > 0 || actions.attackHeld) startAttack();
    }

    const x = player.x;
    const y = player.y;
    const attack = player.attack;
    if (attack) {
      const spec = attack.skill ? skillAttacks[attack.skill] : attacks[attack.step];
      const previousPhase = attack.phase;
      attack.elapsed += dt;
      attack.phase = Math.min(1, attack.elapsed / spec.duration);
      // Advance only on the swing. Recovery hands steering back before the next windup.
      const travelPhase = attack.skill === "rush" ? spec.contact - 0.12 : 0.37;
      const advance = spec.advance * (clamp((attack.phase - 0.12) / travelPhase, 0, 1)
        - clamp((previousPhase - 0.12) / travelPhase, 0, 1));
      const steer = !attack.skill && attack.step !== riseStep && attack.phase > 0.67 ? 0.65 * dt * playerSpeed : 0;
      player.x += Math.cos(attack.angle) * advance + dx * steer;
      player.y += (Math.sin(attack.angle) * advance + dy * steer) * groundY;
      constrain(player);
      if (previousPhase < spec.wind && attack.phase >= spec.wind) arenaAudio.play(spec.sound);
      if (previousPhase < spec.contact && attack.phase >= spec.contact) strike(attack);
      if (attack.phase >= 1 && attack.skill !== "rush") {
        if (attack.step === riseStep) {
          // The rising strike commits to the landing in the same direction.
          player.attack = attackPose(landStep, attack.angle);
        } else if (attack.skill) {
          player.attack = null;
        } else {
          player.previousStep = attack.step;
          player.comboWindow = 0.31;
          player.attack = null;
        }
      }
    } else if (player.speed > 0) {
      player.x += dx * playerSpeed * dt;
      player.y += dy * playerSpeed * groundY * dt;
      constrain(player);
    }
    const travelled = Math.hypot(player.x - x, (player.y - y) / groundY);
    player.moving = !attack && travelled > 0.02;
    if (player.moving) player.walk = (player.walk + travelled) % (Math.PI * 2 / 0.32);
    attackBuffer = Math.max(0, attackBuffer - dt);
  }

  function damagePlayer(damage, angle) {
    if (player.health === 0 || player.immune > 0 || player.attack?.skill === "rush") return false;
    player.health = Math.max(0, player.health - damage);
    player.immune = 0.60;
    player.flash = 0.15;
    player.hurt = { angle, phase: 0 };
    player.attack = null;
    player.comboWindow = 0;
    damageNumber(player, damage, "hurt");
    spawnSparks(player.x, player.y - 15, angle, 9, "hurt");
    shake = 0.11;
    arenaAudio.play("hurt");
    updateHud();
    return true;
  }

  function releaseEnemyAttack(enemy, spec) {
    enemy.cooldown = spec.recovery + randomBetween(0.10, 0.30);
    enemy.strike = enemyStrikeDuration;
    enemy.moveIndex = (enemy.moveIndex + 1) % enemy.moves.length;
    arenaAudio.play(spec.sound);

    switch (enemy.attackType) {
      case "spit":
        projectiles.push({ x: enemy.x, y: enemy.y, angle: enemy.angle, left: spec.reach, damage: spec.damage });
        break;
      case "charge":
        enemy.charge = { left: spec.reach, hit: false };
        break;
      case "hex": {
        const target = enemy.target;
        rings.push({ ...target, radius: spec.radius, age: 0, duration: 0.35, color: "#ed9ee9" });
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
    const travel = Math.min(charge.left, dt * 245);
    const x = enemy.x;
    const y = enemy.y;
    enemy.x += Math.cos(enemy.angle) * travel;
    enemy.y += Math.sin(enemy.angle) * travel * groundY;
    constrain(enemy);
    const moved = distanceBetween({ x, y }, enemy);
    if (!charge.hit && distanceBetween(enemy, player) < 17) {
      charge.hit = damagePlayer(enemyAttacks.charge.damage, enemy.angle);
    }
    charge.left -= travel;
    enemy.strike = enemyStrikeDuration;
    if (charge.left <= 0 || moved < travel * 0.25) enemy.charge = null;
  }

  function updateProjectiles(dt) {
    for (const shot of projectiles) {
      const travel = Math.min(shot.left, dt * 149);
      shot.x += Math.cos(shot.angle) * travel;
      shot.y += Math.sin(shot.angle) * travel * groundY;
      shot.left -= travel;
      if (distanceBetween(shot, player) < 9) {
        damagePlayer(shot.damage, shot.angle);
        shot.left = 0;
      }
    }
    projectiles = projectiles.filter(shot => shot.left > 0);
  }

  function updateEnemy(enemy, dt) {
    enemy.moving = false;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.strike = Math.max(0, enemy.strike - dt);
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
    if (enemy.charge) {
      stepCharge(enemy, dt);
      return;
    }
    if (enemy.stun > 0) {
      enemy.stun -= dt;
      return;
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    if (enemy.windup > 0) {
      enemy.windup = Math.max(0, enemy.windup - dt);
      if (enemy.windup === 0) releaseEnemyAttack(enemy, enemyAttacks[enemy.attackType]);
      return;
    }

    if (enemy.strike > 0) return;

    const nextAttack = enemy.moves[enemy.moveIndex];
    const spec = enemyAttacks[nextAttack];
    const dx = player.x - enemy.x;
    const dy = (player.y - enemy.y) / groundY;
    const distance = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    if (distance <= spec.setup && enemy.cooldown === 0) {
      enemy.angle = targetAngle;
      enemy.attackType = nextAttack;
      if (nextAttack === "hex") enemy.target = { x: player.x, y: player.y };
      enemy.windup = spec.windup;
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
    const walk = enemy.speed * (circling ? 0.55 : 1) * dt;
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
    const actors = [player, ...enemies.filter(enemy => enemy.health > 0)];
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
        const x = distance ? dx / distance * push : push;
        const y = distance ? dy / distance * push * groundY : 0;
        const share = i === 0 ? 0.12 : 0.5;
        a.x -= x * share;
        a.y -= y * share;
        b.x += x * (1 - share);
        b.y += y * (1 - share);
        constrain(a);
        constrain(b);
      }
    }
  }

  function update(dt, actions) {
    time += dt;
    if (run.mode === "play" && actions.attackPressed) attackBuffer = 0.22;
    if (hitPause > 0) {
      hitPause -= dt;
      return;
    }
    shake = Math.max(0, shake - dt);
    if (announcement > 0) {
      announcement -= dt;
      if (announcement <= 0) floorNotice.hidden = true;
    }

    if (run.mode === "play") {
      updatePlayer(dt, actions);
      if (run.mode === "play") {
        for (const enemy of enemies) updateEnemy(enemy, dt);
        updateProjectiles(dt);
        // The final Rush update is protected until enemy attacks and projectiles resolve.
        if (player.attack?.skill === "rush" && player.attack.phase === 1) player.attack = null;
        separate();
        if (player.health > 0 && !player.attack && enemies.every(enemy => enemy.health === 0)) clearFloor();
      }
      updateCooldowns();
    } else {
      for (const enemy of enemies) if (enemy.dead) enemy.dead = Math.min(1, enemy.dead + dt / 0.48);
    }

    for (const ring of rings) ring.age += dt;
    rings = rings.filter(ring => ring.age < ring.duration);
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
    const progress = 1 - enemy.windup / spec.windup;
    const origin = spec.radius ? enemy.target : enemy;
    ctx.save();
    ctx.translate(Math.round(origin.x), Math.round(origin.y));
    ctx.scale(1, groundY);
    ctx.beginPath();
    if (spec.radius) ctx.arc(0, 0, spec.radius, 0, Math.PI * 2);
    else if (spec.lane) {
      ctx.rotate(enemy.angle);
      ctx.rect(0, -spec.lane, spec.reach, spec.lane * 2);
    } else {
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, spec.reach, enemy.angle - spec.halfAngle, enemy.angle + spec.halfAngle);
      ctx.closePath();
    }
    ctx.fillStyle = "rgba(238, 124, 63, " + (0.11 + progress * 0.27) + ")";
    ctx.strokeStyle = "rgba(252, 170, 96, " + (0.43 + progress * 0.46) + ")";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRing(x, y, radius, color, opacity, fill) {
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

  function drawSkillEffects() {
    const attack = player.attack;
    if (attack?.skill === "bell" && attack.phase < attack.contact) {
      drawRing(player.x, player.y, skills.bell.reach, "#e5e8a6", 0.25 + attack.phase * 0.7, true);
    } else if (attack?.skill === "rush" && attack.phase >= 0.12 && attack.phase < attack.contact) {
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
    }
    for (const ring of rings) {
      const phase = ring.age / ring.duration;
      drawRing(ring.x, ring.y, ring.radius * (0.5 + 0.55 * phase), ring.color, 1 - phase, true);
    }
  }

  function render() {
    terrain.draw(ctx, time);
    ctx.save();
    if (shake > 0 && !reducedMotion.matches) {
      ctx.translate(Math.round(Math.sin(time * 237) * shake * 12), Math.round(Math.cos(time * 189) * shake * 8));
    }
    enemies.forEach(drawWarning);
    drawSkillEffects();
    const actors = [player, ...enemies].sort((a, b) => a.y - b.y);
    for (const actor of actors) {
      if (actor === player) {
        const { walkAngle, moving, speed, walk, attack, flash, hurt } = player;
        if (attack && Math.sin(attack.angle) < -0.5) drawSwing(ctx, actor.x, actor.y, attack);
        drawPlayer(ctx, actor.x, actor.y, { angle: walkAngle, moving, speed, walk, attack, time, hurt, flash: flash / 0.15 });
      } else {
        const { type, angle, moving, walk, windup, strike, dead, flash, attackType, variant } = actor;
        drawEnemy(ctx, actor.x, actor.y, {
          type, attackType, angle, moving, walk, time, dead, variant, flash: flash / 0.115,
          windup: windup > 0 ? 1 - windup / enemyAttacks[attackType].windup : 0,
          strike: strike > 0 ? 1 - strike / enemyStrikeDuration * 0.64 : 0
        });
      }
    }
    if (player.attack && Math.sin(player.attack.angle) >= -0.5) drawSwing(ctx, player.x, player.y, player.attack);
    for (const shot of projectiles) {
      drawRing(shot.x, shot.y, 6, "#675a32", 0.8, true);
      ctx.fillStyle = "#c9e593";
      ctx.beginPath();
      ctx.arc(shot.x, shot.y - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const enemy of enemies) {
      if (enemy.health <= 0 || enemy.health === enemy.maxHealth) continue;
      const x = Math.round(enemy.x) - 10;
      const y = Math.round(enemy.y) - 36;
      ctx.fillStyle = "#19201a";
      ctx.fillRect(x - 1, y - 1, 22, 5);
      ctx.fillStyle = "#544339";
      ctx.fillRect(x, y, 20, 3);
      ctx.fillStyle = "#b77851";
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
      ctx.font = "bold " + (number.kind === "heavy" || number.kind === "crit" ? 14 : 11) + "px monospace";
      ctx.strokeStyle = "#24251a";
      ctx.fillStyle = number.kind === "hurt" ? "#ff9980" : number.kind === "heavy" ? "#e6f6a4"
        : number.kind === "crit" ? "#fff1a5" : "#ffd385";
      ctx.strokeText(number.value, x, y);
      ctx.fillText(number.value, x, y);
    }
    ctx.restore();
  }

  function frame(timestamp) {
    const elapsed = lastTimestamp === undefined ? 0 : (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    if (!document.hidden && !portrait.matches) {
      const actions = input.read();
      if (actions.gamepadActive && audioUnlock.hidden && arenaAudio.enabled && !arenaAudio.ready) {
        controllerNeedsAudio = true;
        updateSound();
      }
      const mode = run.mode;
      if (mode === "play") {
        if (engaged && player.health > 0) run.elapsed += elapsed;
        engaged ||= !!(actions.x || actions.y || actions.attackPressed || actions.attackHeld
          || actions.rushPressed || actions.bellPressed);
      }
      update(Math.min(elapsed, 0.05), actions);
      if (mode === "clear") {
        if (actions.confirmPressed) advanceFloor();
      } else if (mode === "won" || mode === "lost") {
        if (actions.navigate && !retryButton.hidden) {
          (document.activeElement === retryButton ? replayButton : retryButton).focus({ preventScroll: true });
        }
        if (actions.confirmPressed) {
          if (!retryButton.hidden && document.activeElement === retryButton) retryFloor();
          else restart();
        }
      }
      render();
    }
    requestAnimationFrame(frame);
  }

  function restart() {
    if (portrait.matches) return;
    reset();
    canvas.focus({ preventScroll: true });
  }

  function syncOrientation() {
    const paused = portrait.matches;
    if (screen.hidden === paused) return;
    if (paused) landscapeFocus = document.activeElement;
    input.clear();
    attackBuffer = 0;
    lastTimestamp = undefined;
    screen.hidden = paused;
    rotatePrompt.hidden = !paused;
    const focus = paused ? rotatePrompt : screen.contains(landscapeFocus) ? landscapeFocus : canvas;
    focus.focus({ preventScroll: true });
  }

  const input = window.ArenaInput.create({
    onReset: restart,
    onSound: toggleSound,
    onModeChange: updateInputHints,
    onGesture(event) {
      if (event.code !== "KeyM" && !event.target?.closest?.("#sound")) unlockSound();
    },
    onClear() { attackBuffer = 0; }
  });
  document.addEventListener("visibilitychange", () => {
    lastTimestamp = undefined;
  });

  get("reset").addEventListener("click", restart);
  replayButton.addEventListener("click", restart);
  retryButton.addEventListener("click", retryFloor);
  continueButton.addEventListener("click", advanceFloor);
  audioUnlock.addEventListener("click", unlockSound);
  sound.addEventListener("click", event => {
    toggleSound();
    if (event.detail > 0) canvas.focus({ preventScroll: true });
  });
  fullscreen.hidden = !(document.fullscreenEnabled && playfield.requestFullscreen);
  async function toggleFullscreen() {
    if (portrait.matches) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playfield.requestFullscreen();
    } catch {
      fullscreen.hidden = true;
    }
    if (!portrait.matches) canvas.focus({ preventScroll: true });
  }
  fullscreen.addEventListener("click", toggleFullscreen);
  get("exit-fullscreen").addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    const active = Boolean(document.fullscreenElement);
    fullscreen.setAttribute("aria-pressed", String(active));
    get("fullscreen-label").textContent = active ? "Exit fullscreen" : "Fullscreen";
  });

  updateInputHints();
  reset();
  updateSound();
  portrait.addEventListener("change", syncOrientation);
  syncOrientation();
  render();
  requestAnimationFrame(frame);
})();
