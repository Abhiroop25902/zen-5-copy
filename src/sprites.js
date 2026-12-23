const sprites = (() => {
  "use strict";

  const INK = "#151c22";
  const NAVY = "#2a3946";
  const IVORY = "#e7e0c5";
  const GLINT = "#fff3d6";
  const GILT = "#ffdc89";
  const FLASH = "#fff6dc";
  const GHOST_LIGHT = "#d4f0df";
  const GHOST_MID = "#85b8a8";
  const GHOST_DARK = "#3e6163";
  const GHOST_EDGE = "#254144";
  const TAU = 2 * Math.PI;
  let ghostMode = false;

  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (start, end, fraction) => start + (end - start) * fraction;
  const smooth = value => {
    const fraction = clamp(value);
    return fraction * fraction * (3 - 2 * fraction);
  };

  function box(ctx, color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function shape(ctx, color, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ramp(ctx, x1, y1, x2, y2, colors) {
    const blend = ctx.createLinearGradient(x1, y1, x2, y2);
    for (const [index, color] of colors.entries()) blend.addColorStop(index / (colors.length - 1), color);
    return blend;
  }

  function path(ctx, color, geometry, edge = INK, thickness = 0.9) {
    ctx.fillStyle = color;
    ctx.fill(geometry);
    if (edge) {
      ctx.strokeStyle = ghostMode ? GHOST_EDGE : edge;
      ctx.lineWidth = thickness;
      ctx.stroke(geometry);
    }
  }

  function oval(ctx, color, x, y, width, height, tilt = 0, outline = null) {
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, tilt, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = ghostMode ? GHOST_EDGE : outline;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  function line(ctx, color, width, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function shadow(ctx, width, reach = 1) {
    oval(ctx, "rgba(9, 17, 17, .20)", 0, 0.8, width, 3.8 * reach);
    oval(ctx, "rgba(9, 17, 17, .27)", 0, 0.6, width * 0.69, 2.5 * reach);
  }

  const GEO = {
    boot: new Path2D("M-3.3 -5.6 Q-3.3 -7.7 -1.8 -8 Q1.4 -8.2 2.6 -6.2 L3.5 -4 Q6.8 -3.7 6.5 -1.2 Q6.3 .3 3.5 .4 L-1.9 .3 Q-4 .2 -3.9 -1.8Z"),
    coat: new Path2D("M-5.5 -14.5 Q0 -16 5.8 -14.5 L7.2 -6.8 Q5.1 -4.5 1.1 -3.2 Q-3.4 -4 -7.1 -5.8Z"),
    body: new Path2D("M-8.7 -18.3 Q-4.7 -21 2.3 -20.1 Q7.8 -20.1 9 -16.4 Q10.6 -13.5 6.9 -11.4 Q4.9 -8.9 .6 -9.4 Q-4.2 -9 -6.7 -11.8 Q-10.2 -13.6 -8.7 -18.3Z"),
    chest: new Path2D("M-5.6 -17.9 Q.3 -20 5.7 -17.9 L6.2 -14.8 Q4.5 -12.5 1 -11.8 Q-3.6 -12.4 -6.2 -15.1Z"),
    helm: new Path2D("M-8.5 -23.7 Q-10.4 -28.5 -6.9 -32.3 Q-3.5 -36 1.9 -35 Q8.6 -34.6 9.6 -29.4 Q11.1 -23.9 7.7 -19.2 Q4.4 -16.5 -1.4 -17.6 Q-6.6 -18.1 -8.5 -23.7Z"),
    crest: new Path2D("M-3.3 -33.8 Q-.8 -36.8 2.6 -36.1 Q5.2 -35.5 6 -32.4 Q3.8 -34.1 2 -34.2 Q-.5 -34.5 -3.3 -33.8Z"),
    frontVisor: new Path2D("M-7.1 -27.4 Q-4.6 -29.6 -.8 -28.2 Q2.4 -29.6 6.7 -28.9 Q8.6 -26.5 7.4 -21.9 Q4.7 -18.4 -.1 -18.6 Q-5 -19 -6.8 -22.1Z"),
    frontRecess: new Path2D("M-6.5 -26.2 Q-3.2 -26.8 -.7 -25.1 Q2.1 -26.8 6.8 -27.1 L6.1 -24.4 Q2.4 -24.3 1.5 -22.4 Q.5 -21.7 -.4 -23.4 Q-3.2 -24.8 -6.2 -24.3Z"),
    sideVisor: new Path2D("M-2.6 -26.9 Q3.4 -30.9 7.8 -29.7 Q11.5 -27.1 11.1 -23 Q8.7 -20.2 4.7 -19.1 Q-.3 -19 -3.1 -21.7Z"),
    sideRecess: new Path2D("M1.5 -26.3 Q6.3 -28.5 10 -27.7 L10.7 -25.4 Q5.4 -25.6 3.7 -23.3 Q1.5 -22.7 1.5 -26.3Z"),
    rearBand: new Path2D("M-8.2 -24.5 Q-1.6 -22.6 8.9 -25.6 L7.7 -21.2 Q5.5 -18.1 -.4 -18.3 Q-6.1 -18.3 -8.2 -24.5Z"),
    facePlate: new Path2D("M-5 -2.5 Q-4.9 -5.3 -2.1 -5.4 L-.8 -6.4 L2.3 -6.4 L3.1 -5 Q6.4 -4.5 6.5 -1.6 L6.8 1.8 Q6.1 4.4 3.4 4.9 L2.1 6 L-.8 6 L-1.9 4.9 Q-5 4.4 -5.6 2.3Z"),
    emblem: new Path2D("M0 -4.4 Q.8 -1.1 4.4 0 Q1.1 .8 0 4.4 Q-.8 1.1 -4.4 0 Q-1.1 -.8 0 -4.4Z")
  };

  function steel(ctx, x1, y1, x2, y2, light) {
    if (ghostMode) return ramp(ctx, x1, y1, x2, y2, [GHOST_LIGHT, GHOST_MID, GHOST_DARK]);
    return ramp(ctx, x1, y1, x2, y2, light
      ? ["#fffbe0", "#c2d1c3", "#5d7b80"]
      : ["#e1e9d9", "#8ca8a8", "#3b5866"]);
  }

  function brass(ctx, x1, y1, x2, y2) {
    if (ghostMode) return ramp(ctx, x1, y1, x2, y2, [GHOST_LIGHT, GHOST_MID, GHOST_DARK]);
    return ramp(ctx, x1, y1, x2, y2, ["#ffdea1", "#bd894d", "#694937"]);
  }

  function boot(ctx, x, y, direction, light) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    path(ctx, ghostMode ? GHOST_DARK : NAVY, GEO.boot, INK, 1.2);
    path(ctx, steel(ctx, 0, -7, 2, -.8, light), GEO.boot);
    if (!ghostMode) {
      line(ctx, "rgba(248, 242, 203, .68)", .55, [[-2.1, -5.1], [1.4, -4.6], [2.8, -3.7]]);
      line(ctx, "#3b5158", .8, [[-2.8, -1.3], [3.5, -1], [5.3, -1.4]]);
    }
    ctx.restore();
  }

  function shoulder(ctx, x, y, angle, light, scale) {
    if (!ghostMode) oval(ctx, "#1a2933", x + .1, y + 1.1, 4.7 * scale, 3.9, angle);
    oval(ctx, steel(ctx, x - 2, y - 4, x + 2, y + 2, light), x, y, 4.5 * scale, 3.45, angle, INK);
    if (!ghostMode) oval(ctx, GILT, x - scale, y - .4, .68, .65);
  }

  function armor(ctx, view, light) {
    path(ctx, ghostMode ? GHOST_DARK : ramp(ctx, -4, -14, 6, -5, ["#547f73", "#365d53", "#28433e"]), GEO.coat);
    if (!ghostMode) {
      if (view === "back") {
        line(ctx, "#82a48a", .65, [[-2.1, -11], [-2.8, -7.1]]);
        line(ctx, "#253e3b", .65, [[1.5, -12], [2.1, -7]]);
      } else {
        line(ctx, brass(ctx, -3, -11, 4, -4), .85, [[-4.7, -10.6], [-4.8, -6.9], [1, -4.5], [5, -6.4]]);
      }
    }
    path(ctx, steel(ctx, -5, -20, 5, -9, light), GEO.body, INK, 1.05);
    path(ctx, steel(ctx, -4, -19, 5, -11, light), GEO.chest, ghostMode ? GHOST_EDGE : "#52666a", .65);
    if (!ghostMode) {
      if (view === "back") {
        line(ctx, "#48636a", .7, [[-4, -16], [-1, -14.5], [4.7, -15]]);
      } else {
        oval(ctx, brass(ctx, -1.9, -15.2, 1.7, -11.8), -.5, -13.5, 1.6, 1.6);
      }
      line(ctx, "#362926", 1.6, [[-5, -10.7], [-1.2, -9.8], [4.8, -10.7]]);
      oval(ctx, "#d6a55c", -.3, -10.2, 1.4, .9);
    }
    shoulder(ctx, -8.5, -15.6, -.49, light, 1);
    shoulder(ctx, 7.4, -15.2, .58, light, .84);
  }

  function helmet(ctx, view, headShift, light, pitch) {
    ctx.save();
    ctx.translate(headShift, 0);
    ctx.translate(0, -24.5);
    ctx.rotate(pitch);
    ctx.translate(0, 24.5);
    path(ctx, steel(ctx, -5.6, -33.7, 6.2, -19.1, light), GEO.helm, INK, 1.1);
    path(ctx, brass(ctx, -.7, -36, 3.8, -33.5), GEO.crest, ghostMode ? GHOST_EDGE : "#705640", .65);
    if (!ghostMode) {
      const glint = new Path2D();
      glint.moveTo(-6.2, -30.7);
      glint.quadraticCurveTo(-3.9, -34.2, 1.3, -33.7);
      ctx.strokeStyle = "rgba(255, 255, 222, .75)";
      ctx.lineWidth = .8;
      ctx.stroke(glint);
      if (view === "back") {
        path(ctx, ramp(ctx, -4, -23, 6, -19, ["#94acaa", "#536f79", "#3c5260"]), GEO.rearBand, "#435a64", .7);
        line(ctx, "rgba(233, 237, 210, .68)", .65, [[-4.7, -23.1], [-1, -22.6], [3.2, -23.3]]);
        oval(ctx, GILT, 2, -21.6, .72, .64);
      } else if (view === "side") {
        path(ctx, steel(ctx, 2, -29, 8, -19, light), GEO.sideVisor, "#52666a", .75);
        path(ctx, INK, GEO.sideRecess, null);
        line(ctx, "#f1cf7d", .72, [[5.1, -26.5], [8.8, -26.9]]);
        oval(ctx, "#786044", -2.7, -23.7, 1.8, 1.45, -.27, "#405358");
        oval(ctx, GILT, -3.1, -24, .66, .54);
      } else {
        path(ctx, steel(ctx, -4, -28, 5, -19, light), GEO.frontVisor, "#52666a", .75);
        path(ctx, INK, GEO.frontRecess, null);
        line(ctx, "#f1cf7d", .72, [[-5.2, -25.6], [-2.6, -25.3]]);
        line(ctx, "#f1cf7d", .72, [[2.5, -25.3], [5.5, -26.1]]);
        line(ctx, "#4b656e", .6, [[-3.5, -21.4], [-1, -20.7], [2.7, -21.3]]);
      }
    }
    ctx.restore();
  }

  function shield(ctx, x, y, light, angle, projection) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(projection, 1);
    if (!ghostMode) oval(ctx, "#191f24", .3, .55, 8.6, 9);
    oval(ctx, brass(ctx, -6, -7.7, 5, 8), 0, 0, 8, 8.4, 0, "#31282a");
    oval(ctx, ghostMode ? GHOST_MID : light ? "#8eab83" : ramp(ctx, -5, -6, 5, 6, ["#478779", "#2c6358", "#1e3b3e"]),
      -.26, -.24, 6.2, 6.65, 0, ghostMode ? GHOST_EDGE : "#554932");
    if (!ghostMode) {
      ctx.save();
      ctx.translate(-.3, -.4);
      path(ctx, brass(ctx, -3, -4, 3, 4), GEO.emblem, "#294948", .48);
      ctx.restore();
      oval(ctx, "#ffdda0", -5.2, -5.2, .7, .52, -.7);
      oval(ctx, "#fff2bd", .1, -1.1, .58, .73);
      oval(ctx, "#dfb570", 4.9, 5.2, .55, .5);
    }
    ctx.restore();
  }

  function mace(ctx, shoulderX, shoulderY, handX, handY, tipX, tipY, light, elbowFlare) {
    const shaftAngle = Math.atan2(tipY - handY, tipX - handX);
    const shaftX = handX - Math.cos(shaftAngle) * 3;
    const shaftY = handY - Math.sin(shaftAngle) * 3;
    const armAngle = Math.atan2(handY - shoulderY, handX - shoulderX);
    const elbowX = mix(shoulderX, handX, .48) - Math.sin(armAngle) * elbowFlare;
    const elbowY = mix(shoulderY, handY, .48) + Math.cos(armAngle) * elbowFlare;
    const arm = [[shoulderX, shoulderY], [elbowX, elbowY], [handX, handY]];
    line(ctx, ghostMode ? GHOST_EDGE : INK, 5.75, arm);
    line(ctx, steel(ctx, shoulderX - 2, shoulderY - 2, handX + 1, handY + 2, light), 4.1, arm);
    line(ctx, ghostMode ? GHOST_EDGE : INK, 3.6, [[shaftX, shaftY], [tipX, tipY]]);
    line(ctx, brass(ctx, shaftX, shaftY - 1.4, shaftX, shaftY + 1.4), 2.1, [[shaftX, shaftY], [tipX, tipY]]);
    oval(ctx, steel(ctx, handX - 2, handY - 2, handX + 2, handY + 2, light), handX, handY, 2.8, 2.1, shaftAngle, INK);
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(shaftAngle);
    path(ctx, steel(ctx, -4, -5, 4, 5.4, light), GEO.facePlate, INK, 1.15);
    if (!ghostMode) {
      oval(ctx, brass(ctx, -4, -4, 5, 4), .7, .6, 3.05, 3.9, 0, "#4f5250");
      line(ctx, "rgba(255, 247, 211, .78)", .7, [[-4.3, -3.1], [-2.1, -4.7], [1.8, -5.2]]);
      line(ctx, "#657778", .7, [[3.2, 4.4], [5.2, 2.6]]);
      oval(ctx, "#ffe4a4", .1, -.9, .76, 1);
    }
    ctx.restore();
  }

  const WEAPON_MOVES = [
    { ready: [-1.42, 17, -22], hit: [0, 30, -10], follow: [1.18, 26, -13], contact: .36, windup: .22, settle: .65 },
    { ready: [1.36, 15, -24], hit: [0, 31, -12], follow: [-1.12, 26, -14], contact: .36, windup: .21, settle: .64 },
    { ready: [-.88, 16, -23], hit: [0, 34, -9], follow: [.37, 30, -8], contact: .36, windup: .19, settle: .68 },
    { ready: [-.48, 20, -8], hit: [0, 30, -19], follow: [-.67, 21, -27], contact: .42, windup: .22, settle: .91 },
    { ready: [-.67, 21, -27], hit: [0, 37, -3.5], follow: [.4, 29, -6], contact: .16, windup: 0, settle: .58 }
  ];
  const BELL_MOVE = { ready: [-.45, 16, -32], hit: [0, 31, -2], follow: [.48, 25, -7], contact: .55, windup: .38, settle: .84 };

  function weaponPose(dx, dy, attack, dodge = null, dashBurst = 0) {
    const sideX = dy;
    const sideY = -dx;
    const idleX = sideX * 14 + dx * (Math.abs(dy) < 0.4 ? 13 : 6);
    const idleY = -23 + sideY * 5 + dy * 5;
    const idleHandX = sideX * 9 + dx * 5;
    const idleHandY = -12 + sideY * 3 + dy * 2;
    if (!attack && dodge) {
      return [
        mix(idleHandX, sideX * 6 - dx * 9, dashBurst),
        mix(idleHandY, -10.5 + sideY * 2 - dy * 4, dashBurst),
        mix(idleX, sideX * 10 - dx * 18, dashBurst),
        mix(idleY, -15 + sideY * 3 - dy * 8, dashBurst)
      ];
    }
    if (!attack) return [idleHandX, idleHandY, idleX, idleY];
    if (attack.skill === "rush") {
      return [sideX * 8 - dx * 3, -14 + sideY * 3, sideX * 14 - dx * 12, -23 + sideY * 5 - dy * 5];
    }

    const {step, phase, angle} = attack;
    const motion = attack.skill === "bell" ? BELL_MOVE : WEAPON_MOVES[step];
    const {ready, hit, follow, windup, settle} = motion;
    const contact = attack.contact ?? motion.contact;
    let pose;
    let idleBlend = 0;
    if (phase < windup) {
      pose = ready;
      idleBlend = 1 - smooth(phase / windup);
    } else if (phase < contact) {
      const progress = ((phase - windup) / (contact - windup)) ** 1.35;
      pose = ready.map((value, index) => mix(value, hit[index], progress));
    } else {
      const progress = 1 - (1 - clamp((phase - contact) / (settle - contact))) ** 2;
      pose = hit.map((value, index) => mix(value, follow[index], progress));
      if (step !== 3) idleBlend = smooth((phase - settle) / (1 - settle));
    }
    const [twist, radius, lift] = pose;
    const reachX = Math.cos(angle + twist);
    const reachY = Math.sin(angle + twist);
    return [
      mix(reachX * 12 + sideX * 4, idleHandX, idleBlend),
      mix(-12 + reachY * 8 + (lift + 10) * .38, idleHandY, idleBlend),
      mix(reachX * radius, idleX, idleBlend),
      mix(reachY * radius * .76 + lift, idleY, idleBlend)
    ];
  }

  function attackMotion(attack) {
    if (!attack) return {drive: 0, coil: 0, weight: 0, jump: 0};
    const {phase, step} = attack;
    if (attack.skill === "rush") {
      const lean = Math.sin(Math.PI * phase);
      return { drive: 5 * lean, coil: lean, weight: lean, jump: 0 };
    }
    if (step === 3 || step === 4) {
      const landing = attack.contact ?? WEAPON_MOVES[4].contact;
      const aboveGround = step === 3 ? 1 - (1 - clamp((phase - .16) / .84)) ** 1.8
        : 1 - clamp(phase / landing) ** 1.6;
      const sink = step === 4 ? Math.sin(Math.PI * clamp((phase - landing) / .42)) : 0;
      const crouch = step === 3 ? .64 * Math.sin(Math.PI * clamp(phase / .25)) : 0;
      return {
        drive: .75 * aboveGround + 1.6 * sink,
        coil: .66 * aboveGround,
        weight: crouch + .28 * aboveGround + .8 * sink,
        jump: 16 * aboveGround
      };
    }
    return {
      drive: Math.sin((phase - .18) * Math.PI) * (phase < .49 ? 4 : 2.5) * (1 - phase),
      coil: Math.sin(Math.PI * clamp(phase / .64)),
      weight: Math.sin(Math.PI * clamp((phase - .22) / .65)),
      jump: 0
    };
  }

  const GAITS = {
    front: { x: 0, y: 4.1, rise: 2.6, splay: 4.5 },
    back: { x: 0, y: 3.6, rise: 2.05, splay: 4.1 },
    side: { x: 6.4, y: 0, rise: 1.55, splay: 3.6 },
    diagonal: { x: 5.6, y: 4.2, rise: 2.15, splay: 4.1 }
  };

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {{ angle?: number, moving?: boolean, speed?: number, walk?: number, time?: number, attack?: any, dodge?: any, flash?: number, hurt?: any, ghost?: number }} [pose]
   */
  function drawPlayer(ctx, x, y, {angle = Math.PI / 2, moving = false, speed = 1, walk = 0, time = 0,
      attack = null, dodge = null, flash = 0, hurt = null, ghost = 0} = {}) {
    const staggered = hurt && hurt.phase < 1;
    const swing = staggered ? null : attack;
    const dashing = !staggered && !swing && Boolean(dodge);
    const rushing = swing?.skill === "rush";
    const dashBurst = dashing
      ? smooth((dodge.phase ?? 0) / 0.16) * (1 - smooth(((dodge.phase ?? 0) - 0.68) / 0.32)) : 0;
    const direction = swing ? swing.angle : dashing ? dodge.angle : Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    const dx = Math.cos(direction);
    const dy = Math.sin(direction);
    const diagonally = Math.abs(dx) > 0.5 && Math.abs(dy) > 0.5;
    const view = dy < -0.55 ? "back" : dy > 0.55 ? "front" : "side";
    const turn = dx < -0.4 ? -1 : 1;
    const brace = staggered ? 1 - smooth((hurt.phase - .15) / .85) : 0;
    const recoilX = staggered ? Math.cos(hurt.angle) * brace : 0;
    const recoilY = staggered ? Math.sin(hurt.angle) * brace : 0;
    const gait = GAITS[diagonally ? "diagonal" : view];
    const effort = .48 + .52 * clamp(speed);
    const stride = moving && !staggered && !swing && !dashing ? Math.sin(walk * .32) * effort : 0;
    const {drive, coil, weight, jump} = attackMotion(swing);
    const lift = staggered ? brace * 1.75
      : swing ? weight * 2.3 : moving && !dashing ? -Math.abs(stride) * gait.rise : Math.sin(time * 5) * .43;
    const stepX = stride * dx * gait.x;
    const stepY = stride * dy * gait.y;
    const light = flash > .24;
    const previousGhost = ghostMode;
    ghostMode = ghost > 0;

    ctx.save();
    try {
      ctx.translate(x, y);
      if (ghostMode) ctx.globalAlpha *= ghost;
      else if (dashing) {
        ctx.save();
        ctx.translate(-dx * dashBurst * 3, -dy * dashBurst * 1.5);
        shadow(ctx, 13 + dashBurst * 5, 1 + dashBurst * 0.12);
        ctx.restore();
      } else {
        shadow(ctx, 13 - jump * .13, 1 - jump * .012);
      }
      const splay = gait.splay + brace * 1.5 + weight * .6;
      const frontX = dashing ? dx * dashBurst * 5.2 : 0;
      const frontY = dashing ? dy * dashBurst * 3.1 : 0;
      const backX = dashing ? -dx * dashBurst * 6.2 : 0;
      const backY = dashing ? -dy * dashBurst * 3.5 : 0;
      const feet = [
        [-splay + stepX + recoilX - dx * jump * .13 + backX, -.5 + stepY - Math.max(0, stride) * gait.rise - recoilY + backY],
        [splay - stepX + recoilX * 2.2 + dx * jump * .14 + frontX, -.5 - stepY - Math.max(0, -stride) * gait.rise + recoilY - jump * .11 + frontY]
      ];
      feet.sort((a, b) => a[1] - b[1]);
      for (const [footX, footY] of feet) {
        boot(ctx, footX + dx * weight * 1.45, footY + dy * weight * 1.2 - jump, turn, light);
      }
      const bodyX = dashing ? dx * dashBurst * 4.5 : dx * drive + recoilX * 3 + stride * dy * .34;
      const bodyY = dashing ? dashBurst * 2.6 + dy * dashBurst * 2.2 : lift + dy * drive + recoilY * 2.9 - jump;
      const bodyTilt = dashing ? dx * dashBurst * 0.24 : dx * (drive * .045 + coil * .04) + recoilX * .085;
      ctx.translate(bodyX, bodyY);
      ctx.rotate(bodyTilt);
      const shieldDrive = rushing ? 11 * Math.sin(Math.PI * swing.phase) : 0;
      const shieldX = dashing
        ? mix(-dy * 10.2 + dx * 3, -dy * 6.5 - dx * 4.5, dashBurst)
        : -dy * (10.2 - coil * 2.6) + dx * (3 + coil * 2.7) - recoilX * 1.95 + dx * shieldDrive;
      const shieldY = dashing
        ? mix(-12.1 + dx * 5.4 + dy * 1.4, -10.2 + dx * 2.5 - dy * 2.5, dashBurst)
        : -12.1 + dx * 5.4 + dy * 1.4 - brace * 4.7 - recoilY * 2.3 + stride * dx * .5 + dy * shieldDrive * .65;
      const shieldTilt = -dx * .15 + brace * .15 * turn - coil * .21 * turn - dashBurst * .18 * turn;
      const projection = 1 - Math.abs(dx) * .29 + brace * .12 - dashBurst * .1;
      const [handX, handY, tipX, tipY] = weaponPose(dx, dy, swing, dashing ? dodge : null, dashBurst);
      const shoulderX = dy * 7 + dx * 1.5;
      const shoulderY = -16.5 - dx * 3;
      const maceX = tipX + recoilX * 2 - stride * dx * .8;
      const maceY = tipY + brace * 2.7 - stride * dy * 1.15;
      const shieldBehind = !rushing && (dy < -.55 || dx < -.75);
      const maceBehind = view === "back" ? tipY < -22.5 : dx > .75 && tipY < -20;
      if (shieldBehind) shield(ctx, shieldX, shieldY, light, shieldTilt, projection);
      if (maceBehind) mace(ctx, shoulderX, shoulderY, handX, handY, maceX, maceY, light, dy * 1.9);
      ctx.save();
      ctx.scale(turn, 1);
      armor(ctx, view, light);
      ctx.translate(0, recoilY * 1.75 + (coil - weight) * .8);
      helmet(ctx, view, (diagonally || view === "side" ? 1.65 : 0) + recoilX * turn * 1.3,
        light, stride * turn * .02 + recoilX * turn * .05 + dashBurst * turn * .08);
      ctx.restore();
      if (!maceBehind) mace(ctx, shoulderX, shoulderY, handX, handY, maceX, maceY, light, dy * 1.9);
      if (!shieldBehind) shield(ctx, shieldX, shieldY, light, shieldTilt, projection);
    } finally {
      ghostMode = previousGhost;
      ctx.restore();
    }
  }

  const SHADE_PALETTES = [
    {edge: "#75666b", light: "#55505f", mid: "#363344", mantle: "#ad805d", mask: "#e4bd85"},
    {edge: "#5e726f", light: "#485e5d", mid: "#293e42", mantle: "#89997e", mask: "#c8d5a0"},
    {edge: "#74657a", light: "#584968", mid: "#3a3048", mantle: "#a68283", mask: "#dbafb2"}
  ];
  const RUNNER_PALETTE = {edge: "#ce9471", light: "#996357", mid: "#623f46", mantle: "#cf8e72", mask: "#f1c7a0"};

  function shadeFoot(ctx, x, y, palette, flash) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    shape(ctx, "#151724", [[-3, -6], [2, -6], [3, -4], [5, -2],
      [5, 1], [-3, 1], [-5, -1], [-5, -4]]);
    shape(ctx, flash ? FLASH : palette.mid, [[-3, -5], [2, -5], [3, -3],
      [4, -1], [3, 0], [-3, 0], [-4, -1], [-4, -3]]);
    box(ctx, flash ? FLASH : palette.edge, -2, -2, 3, 1);
    box(ctx, palette.mantle, 2, -1, 2, 1);
    ctx.restore();
  }

  function shadeMask(ctx, side, reach, palette, alert) {
    const face = side ? 4 : 0;
    const opening = Math.round(reach * 4);
    const eye = alert ? "#ffbf74" : "#eaf1b7";
    const eyeShade = alert ? "#c76949" : "#a4b37c";
    ctx.save();
    ctx.translate(face, 0);
    // A hinged bone mask splits open so the attack has a visible contact pose.
    shape(ctx, "#211c26", [[-5, -15], [7, -15], [9, -10 + opening],
      [3, -6 + opening], [-4, -7 + opening], [-6, -11]]);
    shape(ctx, "#887268", [[-5, -10 + opening], [7, -9 + opening],
      [3, -5 + opening], [-3, -6 + opening]]);
    box(ctx, palette.mask, -2, -8 + opening, 5, 1);
    if (opening > 1) {
      shape(ctx, "#77433e", [[-3, -9 + opening], [5, -9 + opening],
        [1, -7 + opening], [-2, -8 + opening]]);
      box(ctx, palette.mask, 2, -10 + opening, 1, 2);
    }
    const mask = side
      ? [[-4, -21], [3, -21], [9, -17], [8, -14], [5, -12], [2, -9], [-2, -12], [-5, -16]]
      : [[-7, -17], [-5, -21], [-2, -22], [1, -20], [6, -21], [8, -16], [5, -12], [1, -10], [-3, -11]];
    shape(ctx, palette.mantle, mask);
    shape(ctx, palette.mask, [[-5, -17], [-3, -20], [0, -19], [5, -19],
      [6, -16], [4, -14], [2, -15], [0, -13], [-3, -14]]);
    box(ctx, "#fae6b7", -3, -19, 3, 1);
    if (side) {
      shape(ctx, "#28212a", [[0, -17], [7, -17], [7, -15], [3, -14], [0, -15]]);
      box(ctx, eyeShade, 2, -16, 4, 1);
      box(ctx, eye, 5, -16, 2, 1);
      box(ctx, "#332a2e", 5, -12, 2, 1);
    } else {
      shape(ctx, "#28212a", [[-5, -17], [-1, -16], [0, -15], [-1, -14], [-5, -15]]);
      shape(ctx, "#28212a", [[2, -16], [6, -17], [5, -14], [2, -14]]);
      box(ctx, eyeShade, -5, -16, 3, 1);
      box(ctx, eye, -4, -16, 1, 1);
      box(ctx, eyeShade, 3, -16, 3, 1);
      box(ctx, eye, 4, -16, 1, 1);
      box(ctx, "#332a2e", 0, -12, 2, 1);
    }
    ctx.restore();
  }

  function drawSpitter(ctx, {stride, windup, reach, bright, back}) {
    for (const side of [-1, 1]) {
      const foot = side * (10 + stride * 2);
      line(ctx, INK, 4, [[side * 5, -6], [foot, -2], [foot + 2, 0]]);
      line(ctx, "#7b9b67", 2, [[side * 6, -7], [foot, -3], [foot + 1, -1]]);
    }
    oval(ctx, bright ? FLASH : ramp(ctx, -9, -21, 6, -3, ["#b6c77a", "#648258", "#304a42"]),
      -2, -11, 13, 9, -.14, INK);
    shape(ctx, "#405c46", [[-12, -14], [-7, -20], [3, -19], [10, -15], [0, -14], [-5, -10]]);
    line(ctx, "#b0be78", .85, [[-10, -16], [-6, -18], [0, -18], [3, -16]]);
    if (!back) {
      const nose = 11 + reach * 3;
      oval(ctx, windup || reach ? "#dcf5a5" : "#7eaa70", 5, -12, 5 + windup * 2, 6, .5, INK);
      shape(ctx, "#243838", [[7, -14], [nose + 4, -12], [nose, -8], [7, -9]]);
      box(ctx, "#e5f597", 8, -14, 2, 1);
    }
  }

  function drawHexer(ctx, {windup, reach, bright, back}) {
    const glow = windup + reach;
    const shell = bright ? FLASH : "#786393";
    shape(ctx, "#26212d", [[-12, -9], [-8, -24], [0, -33], [8, -25], [12, -9], [6, -6], [2, -9], [-4, -5]]);
    shape(ctx, shell, [[-9, -10], [-5, -24], [0, -30], [7, -23], [9, -10], [4, -9], [1, -12], [-3, -8]]);
    line(ctx, "#ac97c7", .85, [[-7, -17], [-3, -24], [0, -27]]);
    shape(ctx, "#362c48", [[-6, -15], [0, -25], [5, -17], [4, -9], [0, -12]]);
    oval(ctx, "#412f55", 8, -11, 4.6 + glow, 5.5 + glow, -.19, INK);
    oval(ctx, glow > .35 ? "#f6caf1" : "#cf92d0", 8, -12, 2.2 + glow, 3 + glow, -.19);
    if (!back) line(ctx, "#efb9dd", 1.1, [[-3, -21], [0, -19], [2, -21]]);
  }

  function drawArmoredFoe(ctx, {type, stride, reach, windup, bright, back, side}) {
    const keeper = type === "keeper";
    const sentinel = type === "glassSentinel";
    const height = keeper || sentinel ? 8 : 0;
    const plate = sentinel ? "#37565c" : keeper ? "#6b555b" : "#566b6a";
    const face = sentinel ? "#8ec7bd" : keeper ? "#c19769" : "#99a99a";
    const rim = sentinel ? "#c6ffdd" : keeper ? "#e5b174" : "#d0d3a5";
    box(ctx, INK, -10 - stride * 2, -6, 7, 7);
    box(ctx, INK, 4 + stride * 2, -6, 8, 7);
    shape(ctx, INK, [[-15, -10], [-17, -20], [-9, -30 - height], [9, -30 - height], [17, -20], [15, -11], [8, -5], [-6, -5]]);
    shape(ctx, bright ? FLASH : plate, [[-13, -12], [-15, -20], [-8, -28 - height], [8, -28 - height], [15, -20], [12, -11], [7, -7], [-6, -7]]);
    line(ctx, face, 2, [[-12, -18], [-9, -24], [-5, -26 - height], [5, -26 - height], [11, -22]]);
    shape(ctx, face, [[-7, -26 - height], [-4, -32 - height], [6, -32 - height], [9, -25 - height], [6, -22 - height], [-4, -22 - height]]);
    if (keeper) shape(ctx, rim, [[-8, -31 - height], [-10, -37 - height], [-4, -34 - height], [1, -39 - height], [6, -34 - height], [11, -37 - height], [8, -31 - height]]);
    if (sentinel) {
      shape(ctx, rim, [[-8, -36], [0, -48], [9, -38], [5, -34], [-4, -34]]);
      shape(ctx, face, [[0, -46], [0, -34], [5, -34], [8, -38]]);
    }
    if (!back) line(ctx, windup > .3 ? "#ffcc8b" : "#2c3438", 1.9, [[-4, -26 - height], [side ? 8 : 6, -26 - height]]);

    const shieldX = (side ? 12 : 5) + reach * 4 - (back ? 14 : 0);
    ctx.save();
    ctx.translate(shieldX, -13 - height * .42);
    shape(ctx, INK, [[-8, -9], [5, -10], [10, -5], [8, 4], [2, 10], [-7, 6]]);
    shape(ctx, bright ? FLASH : face, [[-7, -8], [4, -8], [8, -4], [6, 3], [2, 8], [-6, 5]]);
    line(ctx, rim, 1.05, [[-5, -5], [3, -6], [6, -4], [4, 3], [2, 5]]);
    if (sentinel) shape(ctx, plate, [[0, -5], [4, 0], [0, 5], [-4, 0]]);
    else box(ctx, plate, -.8, -2, 3, 3);
    ctx.restore();
  }

  const TOWER_FORMS = {
    spitter: drawSpitter, volleySpitter: drawSpitter, sapSower: drawSpitter,
    hexer: drawHexer, mender: drawHexer, rootbinder: drawHexer,
    warden: drawArmoredFoe, gateWarden: drawArmoredFoe,
    stonebreaker: drawArmoredFoe, eliteStonebreaker: drawArmoredFoe,
    keeper: drawArmoredFoe, glassSentinel: drawArmoredFoe
  };

  function drawEnemy(ctx, x, y, {angle = Math.PI / 2, moving = false, walk = 0, time = 0,
      flash = 0, windup = 0, strike = 0, dead = 0, variant = 0, type = "shade",
      bossPhase = 0, charging = false, exposed = false} = {}) {
    if (dead >= 1) return;
    const runner = type === "runner" || type === "twinRunner";
    const palette = runner ? RUNNER_PALETTE : SHADE_PALETTES[variant] || SHADE_PALETTES[0];
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const reach = Math.sin(Math.PI * clamp(strike));
    const stride = moving ? Math.sin(walk * 0.47) : 0;
    const bob = moving ? -Math.abs(stride) * 2 : Math.sin(time * 8 + variant) * 0.55;
    const bright = flash > 0.18;
    const back = dy < -0.58;
    const side = Math.abs(dx) > 0.72;
    const turn = dx < -0.3 ? -1 : 1;
    const ripple = Math.round(reach * 2 + dead * 2);
    const push = reach * 6 - windup * 3;
    const crumple = Math.round(dead * 8);
    const frontFoot = 5 + reach * 3;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha *= 1 - dead;
    shadow(ctx, type === "keeper" || type === "glassSentinel" ? 20 : type === "warden" ? 17 : 13);
    ctx.scale(turn, 1);
    const drawForm = TOWER_FORMS[type];
    if (drawForm) {
      const hover = ["hexer", "mender", "rootbinder"].includes(type) ? 4 + Math.sin(time * 4 + variant) * 2.2 : 0;
      ctx.translate(dx * push * turn, bob + dy * push + crumple - hover);
      drawForm(ctx, {type, stride, windup, reach, bright, back, side});
      if (type === "mender") {
        line(ctx, "#b5f2b2", 2, [[-6, -30], [6, -30]]);
        line(ctx, "#b5f2b2", 2, [[0, -36], [0, -24]]);
      } else if (type === "sapSower") {
        oval(ctx, "#dce885", 0, -28, 3, 3);
      } else if (type === "eliteStonebreaker" || type === "volleySpitter") {
        line(ctx, "#ffb76a", 2, [[-7, -28], [0, -33], [7, -28]]);
      }
      if (charging || exposed || bossPhase > 0) {
        const cueHeight = type === "glassSentinel" ? 14 : 0;
        line(ctx, exposed ? "#f8e9a8" : charging ? "#ffb469" : "#eab9a5", 2,
          [[-9, -39 - cueHeight], [0, -43 - bossPhase - cueHeight], [9, -39 - cueHeight]]);
      }
      ctx.restore();
      return;
    }
    if (runner) ctx.scale(1.18, .71);
    shadeFoot(ctx, frontFoot - stride * 2, -stride * 2 + reach * dy * 3, palette, bright);
    ctx.save();
    ctx.translate(Math.round(dx * push * turn), Math.round(bob + dy * push + windup * 2) + crumple);
    // The low hooked tail, two staggered ears and bone patch define the Shade in silhouette.
    shape(ctx, "#141622", [[-8, -8], [-13, -8], [-16, -11], [-17, -11],
      [-16, -7], [-12, -4], [-7, -4]]);
    box(ctx, palette.edge, -15, -9, 2, 1);
    shape(ctx, "#141622", [[-11, -5], [-13, -9], [-12, -16], [-10, -21],
      [-11, -26 + crumple / 2], [-5, -24], [1, -25], [5, -24], [9, -28 + crumple / 2], [10, -23],
      [12, -20], [14 + ripple, -15], [14 + ripple, -10], [11, -6], [6, -3], [-6, -3]]);
    shape(ctx, bright ? IVORY : palette.mid, [[-10, -6], [-12, -9], [-11, -16], [-9, -20],
      [-10, -24 + crumple / 2], [-5, -23], [1, -24], [6, -23], [9, -25 + crumple / 2], [9, -22],
      [11, -20], [13 + ripple, -15], [13 + ripple, -11], [10, -7], [6, -4], [-6, -4]]);
    shape(ctx, bright ? FLASH : palette.light, [[-11, -15], [-9, -21], [-9, -24],
      [-5, -22], [-1, -23], [4, -23], [7, -22], [8, -24], [8, -20],
      [11, -18], [10, -15], [7, -14], [2, -16], [-4, -14], [-8, -11], [-11, -10]]);
    box(ctx, bright ? FLASH : palette.edge, -9, -20, 2, 2);
    box(ctx, bright ? FLASH : palette.edge, -4, -23, 4, 1);
    box(ctx, palette.light, -9, -8, 4, 1);
    box(ctx, palette.light, 8, -7, 2, 1);
    if (back) {
      shape(ctx, palette.mantle, [[3, -21], [6, -23], [8, -20], [7, -17],
        [4, -14], [2, -16], [4, -18]]);
      box(ctx, palette.mask, 5, -20, 2, 1);
      box(ctx, palette.edge, -4, -12, 5, 1);
      box(ctx, palette.light, -5, -10, 3, 1);
    } else {
      shadeMask(ctx, side, reach, palette, windup > 0.16 || reach > 0.4);
    }
    ctx.restore();
    shadeFoot(ctx, -5 + stride * 2, stride * 2 - reach * dy, palette, bright);
    ctx.restore();
  }

  function ribbon(ctx, angleFrom, angleTo, radius, width, color) {
    const points = [];
    const sampleCount = 19;
    for (let sample = 0; sample <= sampleCount; sample++) {
      const angle = mix(angleFrom, angleTo, sample / sampleCount);
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius * .76]);
    }
    for (let sample = sampleCount; sample >= 0; sample--) {
      const fraction = sample / sampleCount;
      const angle = mix(angleFrom, angleTo, fraction);
      const inner = radius - Math.sin(Math.PI * fraction) * width;
      points.push([Math.cos(angle) * inner, Math.sin(angle) * inner * .76]);
    }
    shape(ctx, color, points);
  }

  const LIFT_TRAIL = new Path2D("M-11 10 Q-12 -5 -4 -16 Q0 -22 9 -29 Q5 -20 3 -15 Q.4 -5 -11 10Z");
  const LIFT_CORE = new Path2D("M-10 7 Q-9 -5 -3 -15 Q2 -22 7 -26 Q3 -21 1.5 -15 Q-1.3 -6 -10 7Z");
  const LAND_TRAIL = new Path2D("M-21 -26 Q-9 -26 8 -10 Q18 0 22 12 Q13 8 7 3 Q-2 -10 -21 -26Z");
  const LAND_CORE = new Path2D("M-17 -23 Q-5 -19 8 -7 Q15 .5 19 9 Q12 5 6 0 Q-3 -11 -17 -23Z");

  function drawVerticalTrail(ctx, angle, progress, active, landing, jump) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const radius = landing ? 36 : 30;
    ctx.save();
    ctx.translate(dx * radius, dy * radius * .76 - (landing ? 4 : 7 + jump * .68));
    ctx.rotate(dy * .20);
    ctx.scale(dx < -.45 ? -1 : 1, 1);
    const growth = .72 + .28 * smooth(progress * 2.2);
    ctx.scale(growth, growth);
    const glow = landing ? LAND_TRAIL : LIFT_TRAIL;
    const core = landing ? LAND_CORE : LIFT_CORE;
    const vapor = ramp(ctx, -10, -24, 14, 10, [
      "rgba(193, 251, 129, .30)", "rgba(155, 233, 116, .85)", "rgba(117, 179, 67, .12)"
    ]);
    const light = ramp(ctx, -14, -20, 11, 8, ["#e0ffc5", "#ffffdf", "#caf387"]);
    path(ctx, vapor, glow, "#a1d66a", 1.05);
    path(ctx, light, core, null);
    if (active && landing) {
      const spread = 8 + progress * 16;
      oval(ctx, "rgba(229, 255, 156, .38)", 6, 3.2, spread, 2.9);
      line(ctx, "#f6ffd7", .85, [[-spread * .66, 5.2], [0, 3.8], [spread, 4.8]]);
    }
    ctx.restore();
  }

  function drawSwing(ctx, x, y, {step, phase, angle, skill, kind, contact = WEAPON_MOVES[step].contact}) {
    if (skill) return;
    const start = Math.max(0, contact - (step === 4 ? .055 : .105));
    const end = contact + (step === 3 ? .23 : .24);
    if (phase < start || phase >= end) return;
    const progress = clamp((phase - start) / (end - start));
    const fade = smooth((phase - start) / (contact - start)) * (1 - smooth((phase - contact - .035) / .205));
    const radius = step === 4 ? 39 : kind === "dash" ? 35 : step === 2 ? 36 : 33;
    const width = step === 2 ? 4.4 : 5.1;
    ctx.save();
    ctx.translate(x, y - 6.5);
    ctx.globalAlpha *= fade;
    if (step >= 3) {
      const { jump } = attackMotion({step, phase, contact});
      drawVerticalTrail(ctx, angle, progress, phase >= contact, step === 4, jump);
    } else {
      const reverse = step === 1 ? -1 : 1;
      const dashStrike = kind === "dash";
      const sweepEnd = angle + reverse * mix(-.29, step === 2 ? .78 : 1.38, smooth(progress * 1.65));
      const sweepStart = angle - reverse * mix(step === 2 ? .96 : 1.5, .19, progress * progress);
      ribbon(ctx, sweepStart, sweepEnd, radius + 1, width + 2.1, dashStrike ? "rgba(165, 232, 118, .75)" : "rgba(140, 199, 84, .66)");
      ribbon(ctx, sweepStart, sweepEnd, radius, width, dashStrike ? "#dfffa8" : "#c6f187");
      ribbon(ctx, mix(sweepStart, sweepEnd, .29), sweepEnd, radius - .8, width * .46, dashStrike ? "#ffffff" : "#fbffe4");
    }
    if (phase >= contact) {
      for (let spark = 0; spark < 4; spark++) {
        const sparkAngle = angle + (spark - 1.5) * (step >= 3 ? .23 : .17);
        const sparkRadius = radius + 2 + (phase - contact) * (24 + spark * 10);
        const sparkX = Math.cos(sparkAngle) * sparkRadius;
        const sparkY = Math.sin(sparkAngle) * sparkRadius * .76 - (step === 3 ? 8 : 0);
        oval(ctx, spark % 2 ? "#d2f597" : "#fcffe4", sparkX, sparkY, 1 - spark * .11, .57, sparkAngle);
      }
    }
    ctx.restore();
  }

  return {drawPlayer, drawEnemy, drawSwing};
})();

export const { drawPlayer, drawEnemy, drawSwing } = sprites;
