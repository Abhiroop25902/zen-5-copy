(() => {
  "use strict";

  const canvas = document.getElementById("arena");
  const ctx = canvas.getContext("2d", { alpha: false });
  const { drawPlayer, drawEnemy, drawSwing } = window.ArenaSprites;
  const terrain = window.ArenaTerrain;
  const arenaAudio = window.ArenaAudio;
  ctx.scale(canvas.width / 480, canvas.height / 270);
  const get = id => document.getElementById(id);

  const healthValue = get("health-value");
  const healthMeter = get("health-meter");
  const healthFill = get("health-fill");
  const waveLabel = get("wave-label");
  const waveNotice = get("wave-notice");
  const waveSteps = [...document.querySelectorAll(".wave-step")];
  const enemyCount = get("enemy-count");
  const outcome = get("outcome");
  const playfield = get("playfield");
  const fullscreen = get("fullscreen");
  const sound = get("sound");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const view = { x: 240, y: 147, radiusX: 175, radiusY: 87 };
  const groundY = 0.78;
  const playerSpeed = 101;
  const riseStep = 3;
  const landStep = 4;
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
  const waves = [
    { health: 30, speed: 36, positions: [[308, 149], [232, 104]] },
    { health: 45, speed: 40, positions: [[149, 108], [328, 117], [289, 202]] },
    { health: 54, speed: 45, positions: [[124, 146], [182, 89], [342, 103], [360, 192]] }
  ];
  const enemyAttacks = [
    { setup: 20, reach: 25, halfAngle: 0.94, windup: 0.32, recovery: 0.65, leap: 24, damage: 12, tell: "shadeTell", sound: "bite" },
    { setup: 29, reach: 36, halfAngle: 0.52, windup: 0.55, recovery: 0.90, leap: 82, damage: 16, tell: "lungeTell", sound: "lunge" }
  ];
  const approaches = [0, 0, -0.95, 0.95, -1.65, 1.65];
  const hurtDuration = 0.29;
  const enemyStrikeDuration = 0.18;
  const directions = {
    KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down",
    KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right"
  };
  const attackKeys = new Set(["KeyJ", "Space"]);
  const down = new Set();
  const pointers = new Map();
  const touchButtons = [...document.querySelectorAll("[data-direction], #touch-attack")];

  let player, enemies, particles, numbers, wave, nextWave, mode, engaged;
  let time, announcement, hitPause, shake, attackBuffer, lastTimestamp;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const pressed = direction => [...down].some(key => directions[key] === direction)
    || [...pointers.values()].some(action => action === direction);
  const holdingAttack = () => [...down].some(key => attackKeys.has(key))
    || [...pointers.values()].includes("attack");

  function constrain(actor) {
    const x = (actor.x - view.x) / view.radiusX;
    const y = (actor.y - view.y) / view.radiusY;
    const boundary = Math.cbrt(Math.abs(x) ** 3 + Math.abs(y) ** 3);
    if (boundary > 1) {
      actor.x = view.x + (actor.x - view.x) / boundary;
      actor.y = view.y + (actor.y - view.y) / boundary;
    }
  }

  function spawnWave(index) {
    const { health, speed, positions } = waves[index];
    enemies = positions.map(([x, y], i) => ({
      x, y, health, maxHealth: health, speed: speed * randomBetween(0.90, 1.10),
      angle: Math.atan2(player.y - y, player.x - x), variant: (i + index) % 3,
      walk: 0, moving: false, windup: 0, strike: 0, stun: 0, flash: 0, vx: 0, vy: 0, dead: 0,
      cooldown: 0.48 + i * 0.24, attackType: Math.floor(randomBetween(0, enemyAttacks.length)),
      decision: randomBetween(0.16, 0.40), approach: 0
    }));
  }

  function reset() {
    clearInput();
    player = {
      x: 211, y: 158, health: 100, angle: 0, horizontal: true, walk: 0, moving: false,
      attack: null, previousStep: -1, comboWindow: 0, flash: 0, immune: 0, hurt: null
    };
    wave = 0;
    mode = "play";
    engaged = false;
    nextWave = 0;
    time = announcement = hitPause = shake = attackBuffer = 0;
    lastTimestamp = undefined;
    particles = [];
    numbers = [];
    waveNotice.hidden = outcome.hidden = true;
    spawnWave(wave);
    updateHud();
  }

  function updateHud() {
    healthValue.textContent = player.health + " / 100";
    healthMeter.setAttribute("aria-valuenow", player.health);
    healthMeter.classList.toggle("low", player.health <= 30);
    healthFill.style.width = player.health + "%";
    const left = enemies.filter(enemy => enemy.health > 0).length;
    waveLabel.textContent = "Wave " + (wave + 1) + " / " + waves.length;
    enemyCount.textContent = left === 1 ? "1 shade remaining" : left + " shades remaining";
    waveSteps.forEach((step, index) => {
      step.classList.toggle("current", index === wave && mode === "play" && left > 0);
      step.classList.toggle("done", index < wave || index === wave && left === 0);
      if (index === wave && mode === "play" && left > 0) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  }

  function announce(message, duration) {
    announcement = duration;
    waveNotice.textContent = message;
    waveNotice.hidden = false;
  }

  function finish(won) {
    mode = won ? "won" : "lost";
    attackBuffer = 0;
    player.moving = false;
    player.attack = null;
    waveNotice.hidden = true;
    get("outcome-title").textContent = won ? "Court cleared" : "The Paladin fell";
    get("outcome-copy").textContent = won ? "All nine shades defeated." : "Restart the trial and try again.";
    outcome.hidden = false;
    get("replay").focus({ preventScroll: true });
    updateHud();
  }

  async function toggleSound() {
    const enabled = await arenaAudio.toggle();
    const changed = sound.getAttribute("aria-pressed") !== String(enabled);
    sound.setAttribute("aria-pressed", String(enabled));
    get("sound-label").textContent = enabled ? "Sound on" : "Sound off";
    if (enabled && changed) arenaAudio.play("wave");
  }

  function spawnSparks(x, y, angle, count, kind) {
    const palettes = {
      hit: ["#fff5ca", "#fbd281", "#e6a14f"],
      heavy: ["#fff9d7", "#e0f4a6", "#a5ca68"],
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
    numbers.push({ x: actor.x, y: actor.y - 26, value: String(damage), life: 0.70, kind });
  }

  function inCone(actor, target, angle, reach, halfAngle) {
    const x = target.x - actor.x;
    const y = (target.y - actor.y) / groundY;
    const distance = Math.hypot(x, y);
    return distance <= reach && (distance < 8
      || x * Math.cos(angle) + y * Math.sin(angle) >= distance * Math.cos(halfAngle));
  }

  function strike(attack) {
    const spec = attacks[attack.step];
    const finisher = attack.step >= riseStep;
    const landing = attack.step === landStep;
    const dx = Math.cos(attack.angle);
    const dy = Math.sin(attack.angle);
    let hit = false;
    let defeated = false;

    for (const enemy of enemies) {
      if (enemy.health <= 0 || !inCone(player, enemy, attack.angle, spec.range + 4, spec.halfAngle)) continue;
      enemy.health = Math.max(0, enemy.health - spec.damage);
      enemy.flash = 0.115;
      enemy.stun = landing ? 0.31 : finisher ? 0.26 : 0.21;
      enemy.vx = dx * spec.push + (enemy.x - player.x) * 0.65;
      enemy.vy = dy * spec.push * groundY + (enemy.y - player.y) * 0.65;
      enemy.windup = 0;
      enemy.cooldown = Math.max(enemy.cooldown, 0.24);
      const hitStyle = finisher ? "heavy" : "hit";
      const sparkHeight = attack.step === riseStep ? 19 : 12;
      spawnSparks(enemy.x - dx * 4, enemy.y - sparkHeight - dy * 4, attack.angle, finisher ? 19 : 11, hitStyle);
      damageNumber(enemy, spec.damage, hitStyle);
      if (enemy.health === 0) {
        enemy.dead = 0.001;
        spawnSparks(enemy.x, enemy.y - 13, attack.angle, 8, "shade");
        defeated = true;
      }
      hit = true;
    }
    if (hit) {
      hitPause = spec.pause;
      shake = landing ? 0.16 : finisher ? 0.10 : 0.067;
      arenaAudio.play(spec.impact);
      if (defeated) arenaAudio.play("shadeFall");
      updateHud();
      if (enemies.every(enemy => enemy.health === 0)) nextWave = wave === waves.length - 1 ? 0.9 : 1.2;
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
    player.angle = angle;
    player.attack = attackPose(attackStep, angle);
    player.comboWindow = 0;
    attackBuffer = 0;
  }

  function updatePlayer(dt) {
    const dx = Number(pressed("right")) - Number(pressed("left"));
    const dy = Number(pressed("down")) - Number(pressed("up"));
    const hasMove = Boolean(dx || dy);
    const inputLength = Math.hypot(dx, dy) || 1;
    player.moving = false;
    player.flash = Math.max(0, player.flash - dt);
    player.immune = Math.max(0, player.immune - dt);
    player.comboWindow = Math.max(0, player.comboWindow - dt);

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

    if (!player.attack && hasMove) {
      player.angle = Math.atan2(dy, dx);
      if (!dy || !dx) player.horizontal = Boolean(dx);
    }
    if (!player.attack && (attackBuffer > 0 || holdingAttack())) startAttack();

    const x = player.x;
    const y = player.y;
    const attack = player.attack;
    if (attack) {
      const spec = attacks[attack.step];
      const previousPhase = attack.phase;
      attack.elapsed += dt;
      attack.phase = Math.min(1, attack.elapsed / spec.duration);
      // Advance only on the swing. Recovery hands steering back before the next windup.
      const advance = spec.advance * (clamp((attack.phase - 0.12) / 0.37, 0, 1)
        - clamp((previousPhase - 0.12) / 0.37, 0, 1));
      const steer = attack.step !== riseStep && attack.phase > 0.67 ? 0.65 * dt * playerSpeed : 0;
      player.x += Math.cos(attack.angle) * advance + dx / inputLength * steer;
      player.y += (Math.sin(attack.angle) * advance + dy / inputLength * steer) * groundY;
      constrain(player);
      if (previousPhase < spec.wind && attack.phase >= spec.wind) arenaAudio.play(spec.sound);
      if (previousPhase < spec.contact && attack.phase >= spec.contact) strike(attack);
      if (attack.phase >= 1) {
        if (attack.step === riseStep) {
          // The rising strike commits to the landing in the same direction.
          player.attack = attackPose(landStep, attack.angle);
        } else {
          player.previousStep = attack.step;
          player.comboWindow = 0.31;
          player.attack = null;
        }
      }
    } else if (hasMove) {
      player.x += dx / inputLength * playerSpeed * dt;
      player.y += dy / inputLength * playerSpeed * groundY * dt;
      constrain(player);
    }
    const travelled = Math.hypot(player.x - x, (player.y - y) / groundY);
    player.moving = !attack && travelled > 0.02;
    if (player.moving) player.walk = (player.walk + travelled) % (Math.PI * 2 / 0.32);
    attackBuffer = Math.max(0, attackBuffer - dt);
  }

  function damagePlayer(enemy, spec) {
    if (player.health === 0 || player.immune > 0
      || !inCone(enemy, player, enemy.angle, spec.reach, spec.halfAngle)) return;
    player.health = Math.max(0, player.health - spec.damage);
    player.immune = 0.60;
    player.flash = 0.15;
    player.hurt = { angle: enemy.angle, phase: 0 };
    player.attack = null;
    player.comboWindow = 0;
    damageNumber(player, spec.damage, "hurt");
    spawnSparks(player.x, player.y - 15, enemy.angle, 9, "hurt");
    shake = 0.11;
    arenaAudio.play("hurt");
    updateHud();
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
    if (enemy.stun > 0) {
      enemy.stun -= dt;
      return;
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    const spec = enemyAttacks[enemy.attackType];
    if (enemy.windup > 0) {
      enemy.windup = Math.max(0, enemy.windup - dt);
      if (enemy.windup === 0) {
        enemy.vx = Math.cos(enemy.angle) * spec.leap;
        enemy.vy = Math.sin(enemy.angle) * spec.leap * groundY;
        enemy.cooldown = spec.recovery + randomBetween(0.10, 0.50);
        enemy.strike = enemyStrikeDuration;
        arenaAudio.play(spec.sound);
        damagePlayer(enemy, spec);
        enemy.attackType = Math.floor(randomBetween(0, enemyAttacks.length));
      }
      return;
    }

    if (enemy.strike > 0) return;

    const dx = player.x - enemy.x;
    const dy = (player.y - enemy.y) / groundY;
    const distance = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    if (distance <= spec.setup && enemy.cooldown === 0) {
      enemy.angle = targetAngle;
      enemy.windup = spec.windup;
      arenaAudio.play(spec.tell);
      return;
    }

    enemy.decision -= dt;
    if (enemy.decision <= 0) {
      // Pick a fresh approach instead of sending every shade straight at the player.
      enemy.approach = approaches[Math.floor(randomBetween(0, approaches.length))];
      enemy.decision = randomBetween(0.23, 0.64);
    }
    const approach = distance > 110 ? enemy.approach * 0.45 : enemy.approach;
    const circling = distance < spec.setup + 3 && enemy.cooldown > 0;
    const strideAngle = targetAngle + (circling ? Math.sign(enemy.approach || 1) * 1.75 : approach);
    const walk = enemy.speed * (circling ? 0.55 : 1) * dt;
    enemy.angle = strideAngle;
    enemy.x += Math.cos(strideAngle) * walk;
    enemy.y += Math.sin(strideAngle) * walk * groundY;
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

  function update(dt) {
    time += dt;
    if (hitPause > 0) {
      hitPause -= dt;
      return;
    }
    shake = Math.max(0, shake - dt);
    if (announcement > 0) {
      announcement -= dt;
      if (announcement <= 0) waveNotice.hidden = true;
    }

    if (mode === "play") {
      updatePlayer(dt);
      for (const enemy of enemies) {
        updateEnemy(enemy, dt);
        if (mode !== "play") break;
      }
      separate();
      if (nextWave > 0) {
        nextWave = Math.max(0, nextWave - dt);
        if (nextWave === 0 && wave === waves.length - 1) finish(true);
        else if (nextWave === 0) {
          wave++;
          const healing = Math.min(18, 100 - player.health);
          player.health += healing;
          spawnWave(wave);
          updateHud();
          announce("Wave " + (wave + 1) + (healing ? " · +" + healing + " health" : ""), 1.1);
          arenaAudio.play("wave");
        }
      }
    }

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
    if (!enemy.windup || enemy.health <= 0) return;
    const angle = enemy.angle;
    const spec = enemyAttacks[enemy.attackType];
    const progress = 1 - enemy.windup / spec.windup;
    ctx.save();
    ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
    ctx.scale(1, groundY);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, spec.reach, angle - spec.halfAngle, angle + spec.halfAngle);
    ctx.closePath();
    ctx.fillStyle = "rgba(238, 124, 63, " + (0.11 + progress * 0.27) + ")";
    ctx.strokeStyle = "rgba(252, 170, 96, " + (0.43 + progress * 0.46) + ")";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    terrain.draw(ctx, time);
    ctx.save();
    if (shake > 0 && !reducedMotion.matches) {
      ctx.translate(Math.round(Math.sin(time * 237) * shake * 12), Math.round(Math.cos(time * 189) * shake * 8));
    }
    enemies.forEach(drawWarning);
    const actors = [player, ...enemies].sort((a, b) => a.y - b.y);
    for (const actor of actors) {
      if (actor === player) {
        const { angle, moving, walk, attack, flash, hurt } = player;
        if (attack && Math.sin(attack.angle) < -0.5) drawSwing(ctx, actor.x, actor.y, attack);
        drawPlayer(ctx, actor.x, actor.y, { angle, moving, walk, attack, time, hurt, flash: flash / 0.15 });
      } else {
        const { angle, moving, walk, windup, strike, dead, flash, attackType, variant } = actor;
        drawEnemy(ctx, actor.x, actor.y, {
          angle, moving, walk, time, dead, variant, flash: flash / 0.115,
          windup: windup > 0 ? 1 - windup / enemyAttacks[attackType].windup : 0,
          strike: strike > 0 ? 1 - strike / enemyStrikeDuration * 0.64 : 0
        });
      }
    }
    if (player.attack && Math.sin(player.attack.angle) >= -0.5) drawSwing(ctx, player.x, player.y, player.attack);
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
      ctx.font = "bold " + (number.kind === "heavy" ? 14 : 11) + "px monospace";
      ctx.strokeStyle = "#24251a";
      ctx.fillStyle = number.kind === "hurt" ? "#ff9980" : number.kind === "heavy" ? "#e6f6a4" : "#ffd385";
      ctx.strokeText(number.value, x, y);
      ctx.fillText(number.value, x, y);
    }
    ctx.restore();
  }

  function frame(timestamp) {
    const dt = lastTimestamp === undefined ? 0 : Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;
    if (!document.hidden) {
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  function clearInput() {
    down.clear();
    pointers.clear();
    for (const button of touchButtons) button.classList.remove("active");
    attackBuffer = 0;
  }

  function restart() {
    reset();
    canvas.focus({ preventScroll: true });
  }

  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { code } = event;
    const isButton = event.target instanceof HTMLButtonElement;
    if ((code === "Space" || code.startsWith("Arrow")) && isButton) return;
    if (code === "KeyR" && !event.repeat) {
      restart();
      return;
    }
    if (code === "KeyM" && !event.repeat) {
      toggleSound();
      return;
    }
    if (!directions[code] && !attackKeys.has(code)) return;
    event.preventDefault();
    if (mode !== "play") return;
    engaged = true;
    if (attackKeys.has(code) && !down.has(code)) attackBuffer = 0.22;
    down.add(code);
  });

  window.addEventListener("keyup", event => down.delete(event.code));
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearInput();
    lastTimestamp = undefined;
  });

  for (const button of touchButtons) {
    const action = button.dataset.direction || "attack";
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || mode !== "play") return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, action);
      button.classList.add("active");
      engaged = true;
      if (action === "attack") attackBuffer = 0.22;
    });
    const release = event => {
      pointers.delete(event.pointerId);
      if (![...pointers.values()].includes(action)) button.classList.remove("active");
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("click", event => {
      if (event.detail !== 0 || mode !== "play") return;
      // A keyboard-activated touch attack is a tap.
      if (action === "attack") {
        engaged = true;
        attackBuffer = 0.22;
      }
    });
  }

  get("reset").addEventListener("click", restart);
  get("replay").addEventListener("click", restart);
  sound.addEventListener("click", event => {
    toggleSound();
    if (event.detail > 0) canvas.focus({ preventScroll: true });
  });
  fullscreen.disabled = !document.fullscreenEnabled;
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playfield.requestFullscreen();
    } catch {
      fullscreen.disabled = true;
    }
    canvas.focus({ preventScroll: true });
  }
  fullscreen.addEventListener("click", toggleFullscreen);
  get("exit-fullscreen").addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    const active = Boolean(document.fullscreenElement);
    fullscreen.setAttribute("aria-pressed", String(active));
    get("fullscreen-label").textContent = active ? "Exit fullscreen" : "Fullscreen";
  });

  reset();
  render();
  requestAnimationFrame(frame);
})();
