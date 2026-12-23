export { drawEnemy } from "./enemySprites.js";

const sprites = (() => {
  "use strict";

  const INK = "#151c22";
  const NAVY = "#2a3946";
  const GILT = "#ffdc89";
  const GHOST_LIGHT = "#d4f0df";
  const GHOST_MID = "#85b8a8";
  const GHOST_DARK = "#3e6163";
  const GHOST_EDGE = "#254144";
  const WIZ_GHOST_LIGHT = "#d8f0ff";
  const WIZ_GHOST_MID = "#86b5e0";
  const WIZ_GHOST_DARK = "#3a4f78";
  const WIZ_GHOST_EDGE = "#223254";
  const TAU = 2 * Math.PI;
  let ghostMode = false;
  let wizardGhost = false;

  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (start, end, fraction) => start + (end - start) * fraction;
  const smooth = value => {
    const fraction = clamp(value);
    return fraction * fraction * (3 - 2 * fraction);
  };

  function ghostEdge() {
    return wizardGhost ? WIZ_GHOST_EDGE : GHOST_EDGE;
  }

  function ghostColors() {
    return wizardGhost
      ? [WIZ_GHOST_LIGHT, WIZ_GHOST_MID, WIZ_GHOST_DARK]
      : [GHOST_LIGHT, GHOST_MID, GHOST_DARK];
  }

  function shape(ctx, color, points, outline = null, thickness = 0.9) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = ghostMode ? ghostEdge() : outline;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }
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
      ctx.strokeStyle = ghostMode ? ghostEdge() : edge;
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
      ctx.strokeStyle = ghostMode ? ghostEdge() : outline;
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
    if (ghostMode) return ramp(ctx, x1, y1, x2, y2, ghostColors());
    return ramp(ctx, x1, y1, x2, y2, light
      ? ["#fffbe0", "#c2d1c3", "#5d7b80"]
      : ["#e1e9d9", "#8ca8a8", "#3b5866"]);
  }

  function brass(ctx, x1, y1, x2, y2) {
    if (ghostMode) return ramp(ctx, x1, y1, x2, y2, ghostColors());
    return ramp(ctx, x1, y1, x2, y2, ["#ffdea1", "#bd894d", "#694937"]);
  }

  function robe(ctx, x1, y1, x2, y2, light) {
    if (ghostMode) return ramp(ctx, x1, y1, x2, y2, ghostColors());
    return ramp(ctx, x1, y1, x2, y2, light
      ? ["#f7f7ff", "#98b8de", "#4c6a98"]
      : ["#5473a8", "#334772", "#1e2a48"]);
  }

  function boot(ctx, x, y, direction, light) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    path(ctx, ghostMode ? ghostColors()[2] : NAVY, GEO.boot, INK, 1.2);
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
    path(ctx, ghostMode ? ghostColors()[2] : ramp(ctx, -4, -14, 6, -5, ["#547f73", "#365d53", "#28433e"]), GEO.coat);
    if (!ghostMode) {
      if (view === "back") {
        line(ctx, "#82a48a", .65, [[-2.1, -11], [-2.8, -7.1]]);
        line(ctx, "#253e3b", .65, [[1.5, -12], [2.1, -7]]);
      } else {
        line(ctx, brass(ctx, -3, -11, 4, -4), .85, [[-4.7, -10.6], [-4.8, -6.9], [1, -4.5], [5, -6.4]]);
      }
    }
    path(ctx, steel(ctx, -5, -20, 5, -9, light), GEO.body, INK, 1.05);
    path(ctx, steel(ctx, -4, -19, 5, -11, light), GEO.chest, ghostMode ? ghostEdge() : "#52666a", .65);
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
    path(ctx, brass(ctx, -.7, -36, 3.8, -33.5), GEO.crest, ghostMode ? ghostEdge() : "#705640", .65);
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
    oval(ctx, ghostMode ? ghostColors()[1] : light ? "#8eab83" : ramp(ctx, -5, -6, 5, 6, ["#478779", "#2c6358", "#1e3b3e"]),
      -.26, -.24, 6.2, 6.65, 0, ghostMode ? ghostEdge() : "#554932");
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
    line(ctx, ghostMode ? ghostEdge() : INK, 5.75, arm);
    line(ctx, steel(ctx, shoulderX - 2, shoulderY - 2, handX + 1, handY + 2, light), 4.1, arm);
    line(ctx, ghostMode ? ghostEdge() : INK, 3.6, [[shaftX, shaftY], [tipX, tipY]]);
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

  function wizardBoot(ctx, x, y, direction, light) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    shape(ctx, ghostMode ? ghostColors()[2] : light ? "#9fb3d4" : "#242c44",
      [[-3, -5], [2, -5.5], [5.5, -2.5], [4.5, 0.2], [-2.5, 0.2], [-3.5, -2]], INK, 1);
    if (!ghostMode) line(ctx, "#c6a062", 0.7, [[-2, -2], [3.5, -2]]);
    ctx.restore();
  }

  function wizardBody(ctx, view, light, dashBurst) {
    const trail = dashBurst * 4.5;
    // Layered battlemage cloak & tunic
    shape(ctx, robe(ctx, -8, -20, 8, -3, light),
      [[-7 - trail * 0.6, -4], [-8.5, -14], [-6, -20], [6, -20], [8.5, -14], [7.5, -4], [1.5, -2.2], [-2.5, -2.5]], INK, 1.1);
    if (!ghostMode) {
      // Gold-trimmed stole & sash
      if (view === "back") {
        shape(ctx, "#233052", [[-6, -19], [6, -19], [8 - trail * 0.4, -6], [-7 - trail * 0.5, -6]], "#182038", 0.7);
        line(ctx, "#d8b16a", 0.9, [[-5.5, -7.5], [0, -6.2], [6.5, -7.5]]);
      } else {
        shape(ctx, "#212e4e", [[-2.6, -19.5], [2.6, -19.5], [3.4, -4], [0, -2.5], [-3.4, -4]]);
        line(ctx, "#e6c178", 1.0, [[-2.6, -18.5], [-3.1, -4.5]]);
        line(ctx, "#e6c178", 1.0, [[2.6, -18.5], [3.1, -4.5]]);
        line(ctx, "#46293d", 1.7, [[-5.5, -11.2], [0, -10.3], [5.5, -11.2]]);
        oval(ctx, "#9ee8ff", 0, -10.6, 1.5, 1.1, 0, "#d8b06a");
      }
    }
    // Mantle shoulders
    oval(ctx, robe(ctx, -10, -19, -4, -13, light), -7.6, -16.2, 4.1, 3.1, -0.35, INK);
    oval(ctx, robe(ctx, 4, -19, 10, -13, light), 7.2, -16.0, 3.6, 2.9, 0.4, INK);
    if (!ghostMode) {
      line(ctx, "#e3bc74", 0.85, [[-9.5, -14.8], [-5, -13.6]]);
      line(ctx, "#e3bc74", 0.85, [[4.8, -13.6], [8.8, -14.6]]);
    }
  }

  function wizardHead(ctx, view, headShift, light, pitch, dashBurst) {
    ctx.save();
    ctx.translate(headShift, 0);
    ctx.translate(0, -24.5);
    ctx.rotate(pitch - dashBurst * 0.14);
    ctx.translate(0, 24.5);

    // Face / hood shadow beneath brim
    oval(ctx, ghostMode ? ghostColors()[2] : "#1d2236", 0, -22.8, 5.8, 5.2, 0, INK);
    if (!ghostMode && view !== "back") {
      if (view === "side") {
        oval(ctx, "#9ef0ff", 3.4, -22.8, 1.5, 1.1);
      } else {
        oval(ctx, "#9ef0ff", -2.2, -22.6, 1.3, 1.0);
        oval(ctx, "#9ef0ff", 2.3, -22.6, 1.3, 1.0);
      }
    }

    // Wide pointed battlemage hat brim
    oval(ctx, robe(ctx, -12, -27, 12, -23, light), 0, -25.8, 11.4, 3.6, -0.06, INK);
    if (!ghostMode) line(ctx, "#e2bc76", 0.9, [[-9.5, -25.4], [0, -23.6], [9.5, -25.4]]);
    // Swept pointed hat cone (sweeps further back while dashing!)
    const tipBack = -6.5 - dashBurst * 4.5;
    shape(ctx, robe(ctx, -8, -40, 7, -25, light),
      [[-6.5, -26.4], [-4.5, -33.5], [tipBack, -39.5], [2.5, -35.8], [6.5, -26.4]], INK, 1.05);
    if (!ghostMode) {
      // Gold hat band & star clasp
      line(ctx, "#e7c076", 1.8, [[-6.1, -27.2], [0, -26.2], [6.1, -27.2]]);
      oval(ctx, "#b8f4ff", view === "side" ? 2.8 : 0, -26.8, 1.4, 1.2, 0, "#75583a");
    }
    ctx.restore();
  }

  function spellPalette(skillId) {
    if (skillId === "forceWall") {
      return {
        glow: "#5ecbff",
        core: "#d8f8ff",
        halo: "rgba(94, 203, 255, 0.44)",
        secondary: "rgba(56, 152, 255, 0.28)",
        ribbon: "#3fa8ff"
      };
    }
    if (skillId === "starfall") {
      return {
        glow: "#ffd86b",
        core: "#fff8cc",
        halo: "rgba(255, 216, 107, 0.48)",
        secondary: "rgba(255, 240, 170, 0.30)",
        ribbon: "#e8a848"
      };
    }
    return {
      glow: "#8fd8ff",
      core: "#d8f6ff",
      halo: "rgba(143, 188, 255, 0.36)",
      secondary: "rgba(156, 128, 255, 0.24)",
      ribbon: "#7664cf"
    };
  }

  function safeNum(value, fallback = 0) {
    return Number.isFinite(value) ? value : fallback;
  }

  function safeRad(value) {
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function safeOval(ctx, color, x, y, rx, ry, tilt = 0, outline = null) {
    const rX = safeRad(rx);
    const rY = safeRad(ry);
    if (rX <= 0 || rY <= 0) return;
    oval(ctx, color, safeNum(x), safeNum(y), rX, rY, safeNum(tilt), outline);
  }

  function wizardTome(ctx, x, y, angle, skillId, casting, time) {
    const cx = safeNum(x);
    const cy = safeNum(y);
    const safeAngle = safeNum(angle, Math.PI / 2);
    const safeTime = safeNum(time);
    const isCasting = Boolean(casting);
    const pal = spellPalette(skillId);
    const pulse = 0.5 + 0.5 * Math.sin(safeTime * (isCasting ? 11 : 4.2));
    const hover = Math.sin(safeTime * 4.4) * (isCasting ? 0.7 : 1.15);
    const spread = isCasting ? 1.16 + pulse * 0.08 : 0.96 + Math.sin(safeTime * 3.0) * 0.035;
    const tilt = isCasting
      ? Math.max(-0.24, Math.min(0.24, Math.cos(safeAngle) * 0.16 + Math.sin(safeAngle) * 0.07))
      : Math.sin(safeTime * 2.4) * 0.055;
    const w = 8.4 * spread;
    const wave = Math.sin(safeTime * (isCasting ? 10 : 5.2)) * (isCasting ? 2.1 : 1.3);
    const wave2 = Math.cos(safeTime * (isCasting ? 8 : 4.2)) * 0.9;
    const coverFill = ghostMode ? ghostColors()[2] : "#1f2648";
    const coverShade = ghostMode ? ghostColors()[2] : "#2b3766";
    const pageFill = ghostMode
      ? ramp(ctx, -w, -3, w, 3, [ghostColors()[0], ghostColors()[1]])
      : ramp(ctx, -w, -4, w, 4, ["#fff7e0", "#f0e1bf", "#fff9e8"]);
    const pageEdge = ghostMode ? ghostColors()[2] : "#cbb58c";
    const edgeColor = ghostMode ? ghostEdge() : INK;

    ctx.save();
    ctx.translate(cx, cy + hover);
    ctx.rotate(tilt);

    // Ambient glow halo behind the open spellbook
    if (!ghostMode) {
      safeOval(ctx, pal.secondary, 0, -0.8, 12.2 * spread + (isCasting ? 3.5 + pulse * 1.8 : 0.7), 7.6 + (isCasting ? 2.5 + pulse * 1.2 : 0.5));
      safeOval(ctx, pal.halo, 0, -0.4, 9.2 * spread + (isCasting ? 2.4 + pulse * 1.2 : 0.4), 5.4 + (isCasting ? 1.8 + pulse * 0.9 : 0.3));
      if (skillId === "starfall" && isCasting) {
        const starR = 11.5 + pulse * 2.6;
        ctx.save();
        ctx.strokeStyle = pal.core;
        ctx.globalAlpha = 0.7 + pulse * 0.25;
        ctx.lineWidth = 0.9;
        for (let i = 0; i < 4; i++) {
          const a = safeTime * 2.2 + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 3.5, -1 + Math.sin(a) * 2.2);
          ctx.lineTo(Math.cos(a) * starR, -1 + Math.sin(a) * starR * 0.6);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (skillId === "forceWall" && isCasting) {
        for (let f = -1; f <= 1; f++) {
          const fx = f * 4.8 + Math.sin(safeTime * 13 + f * 2) * 0.7;
          const fh = 3.6 + (0.5 + 0.5 * Math.sin(safeTime * 16 + f * 1.7)) * 2.8;
          shape(ctx, f === 0 ? pal.core : pal.glow,
            [[fx - 1.3, -2.5], [fx, -2.5 - fh], [fx + 1.3, -2.5]]);
        }
      }
    }

    // Fluttering bookmark ribbon from the lower spine
    shape(ctx, ghostMode ? ghostColors()[1] : pal.ribbon, [
      [-0.7, 2.1], [0.8, 2.1],
      [1.2 + wave * 0.55, 6.2 + wave2 * 0.4],
      [0.3 + wave * 0.85, 8.8],
      [-0.4 + wave * 0.62, 7.1],
      [-1.1 + wave * 0.95, 9.2],
      [-0.8 + wave * 0.45, 5.8]
    ], edgeColor, 0.7);

    // Dark indigo cover boards
    shape(ctx, coverFill, [
      [-w, 0.2], [-w * 0.72, -3.5], [0, -1.7], [0, 3.3], [-w * 0.85, 2.6]
    ], edgeColor, 1.0);
    shape(ctx, coverShade, [
      [w, 0.2], [w * 0.72, -3.5], [0, -1.7], [0, 3.3], [w * 0.85, 2.6]
    ], edgeColor, 1.0);

    // Spine base cap
    shape(ctx, ghostMode ? ghostColors()[2] : "#161c36", [
      [-1.5, 1.9], [1.5, 1.9], [1.1, 3.7], [-1.1, 3.7]
    ], edgeColor, 0.8);

    // Gilt corner clasps
    if (!ghostMode) {
      const gilt = "#ecc472";
      shape(ctx, gilt, [[-w, 0.2], [-w + 1.9, 0.5], [-w * 0.86, 2.6]]);
      shape(ctx, gilt, [[w, 0.2], [w - 1.9, 0.5], [w * 0.86, 2.6]]);
      shape(ctx, gilt, [[-w * 0.72, -3.5], [-w * 0.72 + 1.9, -3.0], [-w * 0.79, -1.8]]);
      shape(ctx, gilt, [[w * 0.72, -3.5], [w * 0.72 - 1.9, -3.0], [w * 0.79, -1.8]]);
    }

    // Thick cream page stack edge beneath splayed leaves
    shape(ctx, pageEdge, [
      [-w * 0.88, 1.2], [0, 2.4], [w * 0.88, 1.2], [w * 0.85, 0.3], [0, 1.6], [-w * 0.85, 0.3]
    ], edgeColor, 0.65);

    // Splayed curved cream parchment pages
    ctx.beginPath();
    ctx.moveTo(0, -1.2);
    ctx.quadraticCurveTo(-w * 0.38, -4.3, -w * 0.88, -1.6);
    ctx.lineTo(-w * 0.90, 0.8);
    ctx.quadraticCurveTo(-w * 0.42, -1.0, 0, 1.9);
    ctx.quadraticCurveTo(w * 0.42, -1.0, w * 0.90, 0.8);
    ctx.lineTo(w * 0.88, -1.6);
    ctx.quadraticCurveTo(w * 0.38, -4.3, 0, -1.2);
    ctx.closePath();
    ctx.fillStyle = pageFill;
    ctx.fill();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Subtle fluttering lifted leaf while casting
    if (isCasting && !ghostMode) {
      const flutter = Math.sin(safeTime * 14) * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -1.0);
      ctx.quadraticCurveTo(w * 0.28, -5.2 - flutter, w * 0.62, -2.9 - flutter * 0.7);
      ctx.lineTo(w * 0.56, -1.4);
      ctx.quadraticCurveTo(w * 0.26, -3.1, 0, 0.8);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 250, 232, 0.78)";
      ctx.fill();
    }

    // Spine / gutter line and subtle script rows
    line(ctx, ghostMode ? ghostEdge() : "#9d835c", 0.85, [[0, -1.2], [0, 2.0]]);
    if (!ghostMode) {
      for (let row = 0; row < 3; row++) {
        const yOff = -1.6 + row * 1.05;
        line(ctx, "rgba(92, 68, 52, 0.5)", 0.55, [[-w * 0.68, yOff + 0.2], [-w * 0.22, yOff - 0.15]]);
        line(ctx, "rgba(92, 68, 52, 0.5)", 0.55, [[w * 0.22, yOff - 0.15], [w * 0.68, yOff + 0.2]]);
      }
      // Subtle center spell glow on the gutter
      safeOval(ctx, pal.glow, 0, -0.5, isCasting ? 2.1 + pulse * 0.7 : 1.1, isCasting ? 1.5 + pulse * 0.5 : 0.8);
    }

    // Hovering glowing runes above the open pages
    const runeCount = isCasting ? 3 : 2;
    for (let i = 0; i < runeCount; i++) {
      const phase = safeTime * (isCasting ? 4.4 : 2.3) + i * (TAU / runeCount);
      const rx = Math.sin(phase) * (isCasting ? 5.6 : 4.1);
      const ry = -4.8 - (i * 1.4 + Math.cos(phase * 1.3) * 1.2 + (isCasting ? 1.5 : 0));
      const rSize = isCasting ? 1.55 + pulse * 0.35 : 1.05 + (i % 2) * 0.2;
      if (ghostMode) {
        safeOval(ctx, WIZ_GHOST_LIGHT, rx, ry, rSize, rSize);
      } else {
        safeOval(ctx, pal.halo, rx, ry, rSize * 2.0, rSize * 2.0);
        shape(ctx, pal.glow, [
          [rx, ry - rSize],
          [rx + rSize * 0.75, ry],
          [rx, ry + rSize],
          [rx - rSize * 0.75, ry]
        ]);
        safeOval(ctx, pal.core, rx, ry, rSize * 0.45, rSize * 0.45);
      }
    }

    ctx.restore();
  }

  function wizardCastPose(dx, dy, attack, dodge, dashBurst, time) {
    const safeTime = safeNum(time);
    const burst = clamp(safeNum(dashBurst));
    const sideX = dy;
    const sideY = -dx;
    const bob = Math.sin(safeTime * 4.5) * 0.85;
    const rSh = [-sideX * 7.2 + dx * 1.2, -15.6 - sideY * 2.2 + dy * 1.0];
    const lSh = [sideX * 7.2 + dx * 1.2, -15.6 + sideY * 2.2 + dy * 1.0];

    const idleR = [-sideX * 8.4 + dx * 5.0, -11.4 - sideY * 1.8 + dy * 2.4 + bob * 0.55];
    const idleL = [sideX * 10.6 + dx * 5.2, -13.9 + sideY * 2.2 + dy * 1.9 - bob * 0.65];
    const idleTome = [sideX * 13.6 + dx * 4.8, -19.8 + sideY * 2.6 + dy * 1.6 + bob * 1.1];

    if (!attack && dodge) {
      return {
        rSh,
        lSh,
        rHand: [mix(idleR[0], -sideX * 8.6 - dx * 9.5, burst), mix(idleR[1], -11.8 - sideY * 1.8 - dy * 4.2, burst)],
        lHand: [mix(idleL[0], sideX * 8.6 - dx * 9.5, burst), mix(idleL[1], -11.8 + sideY * 1.8 - dy * 4.2, burst)],
        tome: [mix(idleTome[0], sideX * 11.2 - dx * 10.6, burst), mix(idleTome[1], -18.8 + sideY * 2.0 - dy * 3.8, burst)],
        angle: safeNum(dodge.angle, Math.atan2(dy, dx)),
        casting: false,
        skillId: null,
        castFlash: null,
        rMode: "open",
        lMode: "open"
      };
    }

    if (!attack) {
      return {
        rSh,
        lSh,
        rHand: idleR,
        lHand: idleL,
        tome: idleTome,
        angle: Math.atan2(dy, dx),
        casting: false,
        skillId: null,
        castFlash: null,
        rMode: "relaxed",
        lMode: "open"
      };
    }

    const phase = clamp(safeNum(attack.phase));
    const angle = safeNum(attack.angle, Math.atan2(dy, dx));
    const skillId = attack.skillId ?? null;
    const step = attack.step ?? 0;
    const fwdX = Math.cos(angle);
    const fwdY = Math.sin(angle);
    const perpX = fwdY;
    const perpY = -fwdX;

    if (skillId === "forceWall") {
      const push = smooth(phase / 0.18) * (1 - smooth((phase - 0.72) / 0.28));
      const spread = mix(5.5, 11.4, smooth(phase / 0.28));
      const reach = mix(6.0, 13.6, push);
      return {
        rSh,
        lSh,
        rHand: [fwdX * reach - perpX * spread, -13.2 + fwdY * reach * 0.72 - perpY * spread * 0.38],
        lHand: [fwdX * reach + perpX * spread, -13.2 + fwdY * reach * 0.72 + perpY * spread * 0.38],
        tome: [fwdX * mix(5.0, 10.6, push), -20.8 + fwdY * mix(1.6, 5.8, push) - push * 1.2],
        angle,
        casting: true,
        skillId,
        castFlash: null,
        rMode: "open",
        lMode: "open"
      };
    }

    if (skillId === "starfall") {
      const lift = smooth(phase / 0.22) * (1 - smooth((phase - 0.76) / 0.24));
      return {
        rSh,
        lSh,
        rHand: [-perpX * mix(7.6, 9.6, lift) + fwdX * 1.5, mix(-13.5, -27.8, lift)],
        lHand: [perpX * mix(7.6, 9.6, lift) + fwdX * 1.5, mix(-13.5, -27.8, lift)],
        tome: [fwdX * 1.4, mix(-24.5, -39.5, lift)],
        angle,
        casting: true,
        skillId,
        castFlash: null,
        rMode: "open",
        lMode: "open"
      };
    }

    if (attack.kind === "dash") {
      const snap = smooth(phase / 0.14) * (1 - smooth((phase - 0.62) / 0.38));
      return {
        rSh,
        lSh,
        rHand: [mix(-perpX * 6 + fwdX * 4, fwdX * 16.4 - perpX * 1.2, snap), mix(-12.5, -13.4 + fwdY * 11.4, snap)],
        lHand: [mix(perpX * 8, perpX * 9.8 - fwdX * 4.5, snap), mix(-13.5, -12.6 - fwdY * 3.0, snap)],
        tome: [perpX * 11.6 + fwdX * mix(3.2, 7.2, snap), -19.6 + fwdY * 2.8 - snap * 1.4],
        angle,
        casting: true,
        skillId: null,
        castFlash: null,
        rMode: "open",
        lMode: "relaxed"
      };
    }

    const pulse = Math.sin(Math.PI * clamp(phase / 0.78));
    if (step === 0) {
      const rHand = [mix(-perpX * 7 + fwdX * 3.2, fwdX * 15.8 - perpX * 1.8, pulse), mix(-12.0, -13.2 + fwdY * 10.6, pulse)];
      return {
        rSh,
        lSh,
        rHand,
        lHand: [perpX * 9.8 + fwdX * 3.8, -14.2 + perpY * 1.8 + fwdY * 2.0],
        tome: [perpX * 12.2 + fwdX * 5.2, -20.2 + fwdY * 2.2 - pulse * 1.2],
        angle,
        casting: true,
        skillId: null,
        castFlash: pulse > 0.25 && phase < 0.72
          ? { x: rHand[0] + fwdX * 3.6, y: rHand[1] + fwdY * 2.5, strength: pulse }
          : null,
        rMode: "open",
        lMode: "open"
      };
    }

    if (step === 1) {
      const sweep = mix(-0.72, 0.56, smooth(phase / 0.55));
      const sx = Math.cos(angle + sweep);
      const sy = Math.sin(angle + sweep);
      return {
        rSh,
        lSh,
        rHand: [-perpX * mix(7.2, 9.6, pulse) - fwdX * mix(-2.0, 4.6, pulse), -12.4 - fwdY * pulse * 2.8],
        lHand: [mix(perpX * 8.0 + fwdX * 3.0, sx * 15.4 + perpX * 1.5, pulse), mix(-13.0, -13.2 + sy * 10.4, pulse)],
        tome: [perpX * 8.6 + fwdX * 8.2, -20.2 + fwdY * 2.6 - pulse * 1.2],
        angle,
        casting: true,
        skillId: null,
        castFlash: null,
        rMode: "relaxed",
        lMode: "flick"
      };
    }

    if (step === 2) {
      const flick = smooth(phase / 0.26) * (1 - smooth((phase - 0.70) / 0.30));
      const wing = mix(6.5, 13.8, flick);
      const fwd = mix(5.0, 8.6, flick);
      return {
        rSh,
        lSh,
        rHand: [-perpX * wing + fwdX * fwd, -13.6 + fwdY * 5.2 - perpY * wing * 0.34],
        lHand: [perpX * wing + fwdX * fwd, -13.6 + fwdY * 5.2 + perpY * wing * 0.34],
        tome: [fwdX * mix(6.0, 10.6, flick), -21.6 + fwdY * 3.0 - flick * 2.1],
        angle,
        casting: true,
        skillId: null,
        castFlash: null,
        rMode: "flick",
        lMode: "flick"
      };
    }

    const press = smooth(phase / 0.22) * (1 - smooth((phase - 0.76) / 0.24));
    const reach = mix(6.5, 14.5, press);
    const gap = mix(4.5, 2.1, press);
    return {
      rSh,
      lSh,
      rHand: [fwdX * reach - perpX * gap, -13.2 + fwdY * mix(3.5, 9.6, press)],
      lHand: [fwdX * reach + perpX * gap, -13.2 + fwdY * mix(3.5, 9.6, press)],
      tome: [fwdX * mix(5.2, 11.4, press), -18.8 + fwdY * mix(2.5, 7.2, press)],
      angle,
      casting: true,
      skillId: null,
      castFlash: null,
      rMode: "clasp",
      lMode: "clasp"
    };
  }

  function drawWizardArm(ctx, sh, hand, light, sideSign, angle, mode, castFlash) {
    const sx = safeNum(sh[0]);
    const sy = safeNum(sh[1]);
    const hx = safeNum(hand[0]);
    const hy = safeNum(hand[1]);
    const edge = ghostMode ? ghostEdge() : INK;
    const midX = mix(sx, hx, 0.48) + sideSign * 0.9;
    const midY = mix(sy, hy, 0.48) + 1.8;
    const dir = Math.atan2(hy - midY, hx - midX);
    const nx = -Math.sin(dir);
    const ny = Math.cos(dir);
    const baseW = 2.0;
    const cuffW = 2.75;
    const cuffX = hx - Math.cos(dir) * 1.4;
    const cuffY = hy - Math.sin(dir) * 1.4;

    // Tapered battlemage sleeve with flared cuff
    const sleeve = [
      [sx + nx * baseW, sy + ny * baseW],
      [midX + nx * 2.25, midY + ny * 2.25],
      [cuffX + nx * cuffW, cuffY + ny * cuffW],
      [cuffX - nx * cuffW, cuffY - ny * cuffW],
      [midX - nx * 2.25, midY - ny * 2.25],
      [sx - nx * baseW, sy - ny * baseW]
    ];
    shape(ctx, robe(ctx, sx - 2, sy - 2, hx + 1, hy + 2, light), sleeve, edge, 0.95);

    // Gold cuff band
    if (!ghostMode) {
      line(ctx, "#e6c178", 1.25, [
        [cuffX + nx * (cuffW - 0.15), cuffY + ny * (cuffW - 0.15)],
        [cuffX - nx * (cuffW - 0.15), cuffY - ny * (cuffW - 0.15)]
      ]);
    }

    // Articulated caster hand
    const palmDir = Number.isFinite(angle) && (mode === "open" || mode === "clasp") ? angle : dir;
    const skin = ghostMode ? ghostColors()[0] : "#f5dfc7";
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(palmDir);
    safeOval(ctx, skin, 0.4, 0, 1.9, 1.45, 0, edge);
    if (mode === "open") {
      line(ctx, edge, 0.75, [[1.7, -0.7], [2.9, -1.1]]);
      line(ctx, edge, 0.75, [[1.9, 0], [3.2, 0]]);
      line(ctx, edge, 0.75, [[1.7, 0.7], [2.8, 1.1]]);
    } else if (mode === "flick") {
      line(ctx, edge, 0.75, [[1.5, -0.9], [3.0, -1.7]]);
      line(ctx, edge, 0.75, [[1.8, -0.1], [3.4, -0.2]]);
      line(ctx, edge, 0.75, [[1.5, 0.9], [2.9, 1.5]]);
    } else if (mode === "clasp") {
      line(ctx, edge, 0.75, [[1.6, -0.45], [3.0, -0.2]]);
      line(ctx, edge, 0.75, [[1.6, 0.45], [3.0, 0.2]]);
    }
    ctx.restore();

    // Hit 1 right-hand palm cyan casting flash
    if (castFlash && !ghostMode) {
      const fx = safeNum(castFlash.x);
      const fy = safeNum(castFlash.y);
      const s = clamp(safeNum(castFlash.strength));
      safeOval(ctx, "rgba(143, 216, 255, 0.52)", fx, fy, 4.6 + s * 2.2, 3.8 + s * 1.8, palmDir);
      safeOval(ctx, "#d8f6ff", fx, fy, 2.3 + s * 1.0, 2.0 + s * 0.9, palmDir);
      safeOval(ctx, "#ffffff", fx, fy, 1.1 + s * 0.5, 1.0 + s * 0.4, palmDir);
    }
  }

  function wizardHands(ctx, dx, dy, attack, dodge, dashBurst, light, time, layer = "all") {
    const pose = wizardCastPose(dx, dy, attack, dodge, dashBurst, time);
    const drawBackSide = dx >= 0 ? "l" : "r";
    const drawRight = layer === "all" || (layer === "back" ? drawBackSide === "r" : drawBackSide !== "r");
    const drawLeft = layer === "all" || (layer === "back" ? drawBackSide === "l" : drawBackSide !== "l");
    if (drawRight) drawWizardArm(ctx, pose.rSh, pose.rHand, light, -1, pose.angle, pose.rMode, pose.castFlash);
    if (drawLeft) drawWizardArm(ctx, pose.lSh, pose.lHand, light, 1, pose.angle, pose.lMode, null);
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

    const { step, phase, angle } = attack;
    const motion = attack.skill === "bell" ? BELL_MOVE : WEAPON_MOVES[step];
    const { ready, hit, follow, windup, settle } = motion;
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

  function attackMotion(attack, heroClass = "paladin") {
    if (!attack) return { drive: 0, coil: 0, weight: 0, jump: 0 };
    const { phase, step } = attack;
    if (heroClass === "wizard") {
      const p = clamp(safeNum(phase));
      const recoil = attack.skillId === "starfall" ? Math.sin(Math.PI * p) * 1.4
        : attack.skillId === "forceWall" ? Math.sin(Math.PI * p) * 2.4
        : Math.sin(Math.PI * clamp(p / 0.7)) * 2.2;
      return { drive: recoil, coil: recoil * 0.25, weight: recoil * 0.2, jump: 0 };
    }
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
   * @param {{ heroClass?: string, angle?: number, moving?: boolean, speed?: number, walk?: number, time?: number, attack?: any, dodge?: any, flash?: number, hurt?: any, ghost?: number }} [pose]
   */
  function drawPlayer(ctx, x, y, { heroClass = "paladin", angle = Math.PI / 2, moving = false, speed = 1, walk = 0, time = 0,
      attack = null, dodge = null, flash = 0, hurt = null, ghost = 0 } = {}) {
    const isWizard = heroClass === "wizard";
    const staggered = hurt && hurt.phase < 1;
    const swing = staggered ? null : attack;
    const dashing = !staggered && !swing && Boolean(dodge);
    const rushing = !isWizard && swing?.skill === "rush";
    const dashBurst = dashing
      ? smooth((dodge.phase ?? 0) / 0.16) * (1 - smooth(((dodge.phase ?? 0) - 0.68) / 0.32)) : 0;
    const direction = swing ? safeNum(swing.angle, angle) : dashing ? safeNum(dodge.angle, angle) : Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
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
    const { drive, coil, weight, jump } = attackMotion(swing, heroClass);
    const lift = staggered ? brace * 1.75
      : swing ? weight * 2.3 : moving && !dashing ? -Math.abs(stride) * gait.rise : Math.sin(time * 5) * .43;
    const stepX = stride * dx * gait.x;
    const stepY = stride * dy * gait.y;
    const light = flash > .24;
    const previousGhost = ghostMode;
    const previousWizardGhost = wizardGhost;
    ghostMode = ghost > 0;
    wizardGhost = isWizard;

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
        shadow(ctx, (isWizard ? 12 : 13) - jump * .13, 1 - jump * .012);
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
        if (isWizard) wizardBoot(ctx, footX + dx * weight * 1.2, footY + dy * weight * 1.0, turn, light);
        else boot(ctx, footX + dx * weight * 1.45, footY + dy * weight * 1.2 - jump, turn, light);
      }
      const bodyX = dashing ? dx * dashBurst * 4.5 : dx * drive + recoilX * 3 + stride * dy * .34;
      const bodyY = dashing ? dashBurst * 2.6 + dy * dashBurst * 2.2 : lift + dy * drive + recoilY * 2.9 - jump;
      const bodyTilt = dashing ? dx * dashBurst * 0.24 : dx * (drive * .045 + coil * .04) + recoilX * .085;
      ctx.translate(bodyX, bodyY);
      ctx.rotate(bodyTilt);

      if (isWizard) {
        const castPose = wizardCastPose(dx, dy, swing, dashing ? dodge : null, dashBurst, time);
        const isStarfall = castPose.skillId === "starfall";
        const tomeBehind = view === "back"
          ? !isStarfall
          : view === "side" && !isStarfall && (dx < 0 ? castPose.tome[0] > 6 : castPose.tome[0] < -6);
        const handsLayerBack = view === "back" ? "all" : view === "side" ? "back" : null;
        const handsLayerFront = view === "back" ? null : view === "side" ? "front" : "all";
        if (tomeBehind) {
          wizardTome(ctx, castPose.tome[0], castPose.tome[1], castPose.angle, castPose.skillId, castPose.casting, time);
        }
        if (handsLayerBack) {
          wizardHands(ctx, dx, dy, swing, dashing ? dodge : null, dashBurst, light, time, handsLayerBack);
        }
        ctx.save();
        ctx.scale(turn, 1);
        wizardBody(ctx, view, light, dashBurst);
        ctx.translate(0, recoilY * 1.6 + (coil - weight) * 0.6);
        wizardHead(ctx, view, (diagonally || view === "side" ? 1.4 : 0) + recoilX * turn * 1.2,
          light, stride * turn * 0.02 + recoilX * turn * 0.05, dashBurst);
        ctx.restore();
        if (handsLayerFront) {
          wizardHands(ctx, dx, dy, swing, dashing ? dodge : null, dashBurst, light, time, handsLayerFront);
        }
        if (!tomeBehind) {
          wizardTome(ctx, castPose.tome[0], castPose.tome[1], castPose.angle, castPose.skillId, castPose.casting, time);
        }
      } else {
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
      }
    } finally {
      ghostMode = previousGhost;
      wizardGhost = previousWizardGhost;
      ctx.restore();
    }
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

  function drawSwing(ctx, x, y, { step, phase, angle, skill, kind, ranged, contact = WEAPON_MOVES[step]?.contact ?? 0.34 }) {
    if (skill) return;
    if (ranged) {
      const safeX = safeNum(x);
      const safeY = safeNum(y);
      const safeAngle = safeNum(angle, Math.PI / 2);
      const safePhase = clamp(safeNum(phase));
      const safeContact = clamp(safeNum(contact, 0.34));
      const isCrescent = step === 3 && kind !== "dash";
      const start = Math.max(0, safeContact - (isCrescent ? 0.08 : 0.10));
      const end = safeContact + (isCrescent ? 0.30 : 0.22);
      if (safePhase < start || safePhase >= end) return;
      const inSpan = Math.max(0.01, safeContact - start);
      const outSpan = Math.max(0.01, end - safeContact);
      const fade = smooth((safePhase - start) / inSpan) * (1 - smooth((safePhase - safeContact) / outSpan));
      const progress = clamp((safePhase - start) / Math.max(0.01, end - start));
      const dx = Math.cos(safeAngle);
      const dy = Math.sin(safeAngle);
      ctx.save();
      ctx.globalAlpha *= fade;
      if (isCrescent) {
        // Hit 4: vivid curved piercing crescent shockwave sweeping forward
        const dist = 14 + progress * 24;
        const scale = 0.78 + progress * 0.48;
        ctx.translate(safeX + dx * dist, safeY - 14 + dy * dist * 0.74);
        ctx.rotate(safeAngle);
        ctx.scale(scale, scale);

        // Outer cyan-blue aura crescent
        ctx.beginPath();
        ctx.moveTo(-6, -20);
        ctx.quadraticCurveTo(18, 0, -6, 20);
        ctx.quadraticCurveTo(4, 0, -6, -20);
        ctx.closePath();
        ctx.fillStyle = "rgba(68, 186, 255, 0.56)";
        ctx.fill();

        // Mid vivid cyan crescent
        ctx.beginPath();
        ctx.moveTo(-3, -16.5);
        ctx.quadraticCurveTo(15.5, 0, -3, 16.5);
        ctx.quadraticCurveTo(5.5, 0, -3, -16.5);
        ctx.closePath();
        ctx.fillStyle = "#8fd8ff";
        ctx.fill();

        // Bright white inner core
        ctx.beginPath();
        ctx.moveTo(0, -11.5);
        ctx.quadraticCurveTo(12.2, 0, 0, 11.5);
        ctx.quadraticCurveTo(6.2, 0, 0, -11.5);
        ctx.closePath();
        ctx.fillStyle = "#f4fdff";
        ctx.fill();

        // Trailing arcane sparks
        for (let i = 0; i < 6; i++) {
          const frac = (i - 2.5) / 2.5;
          const sx = -4 - (i % 3) * 4.5 - progress * 9;
          const sy = frac * 14;
          safeOval(ctx, i % 2 === 0 ? "#ffffff" : "#8fd8ff", sx, sy, Math.max(0.4, 1.5 - (i % 3) * 0.3), 0.7, 0);
        }
      } else {
        // Hits 1–3 & Dash-Attack: hand-cast arcane muzzle ring/burst
        const perpX = dy;
        const perpY = -dx;
        const isDash = kind === "dash";
        const isTwin = !isDash && step === 2;
        const lateral = isDash ? 0 : step === 0 ? -3.2 : step === 1 ? 3.2 : 0;
        const cx = safeX + dx * (isDash ? 21 : 19) + perpX * lateral;
        const cy = safeY - 13.5 + dy * (isDash ? 14 : 13) + perpY * lateral * 0.45;
        const r = Math.max(0.5, (isDash ? 9.2 : isTwin ? 8.4 : 7.2) * (0.65 + 0.65 * progress));
        const centers = isTwin
          ? [[cx - perpX * 6.5, cy - perpY * 3.0], [cx + perpX * 6.5, cy + perpY * 3.0]]
          : [[cx, cy]];
        for (const [mx, my] of centers) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(safeAngle);
          safeOval(ctx, "rgba(138, 224, 255, 0.34)", 0, 0, r * 0.72, r * 1.05);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.56, r * 0.92, 0, 0, TAU);
          ctx.strokeStyle = "#8fd8ff";
          ctx.lineWidth = isDash ? 2.2 : 1.7;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.38, r * 0.65, 0, 0, TAU);
          ctx.strokeStyle = "#e8faff";
          ctx.lineWidth = 1.0;
          ctx.stroke();
          // Radiating muzzle burst rays
          const rays = isDash ? 6 : 4;
          for (let i = 0; i < rays; i++) {
            const ra = (i / rays) * TAU + progress * 0.6;
            const r0 = r * 0.42;
            const r1 = r * (1.05 + 0.25 * progress);
            line(ctx, "#d8f6ff", 0.9, [
              [Math.cos(ra) * r0 * 0.62, Math.sin(ra) * r0],
              [Math.cos(ra) * r1 * 0.68, Math.sin(ra) * r1]
            ]);
          }
          safeOval(ctx, "#ffffff", 0, 0, r * 0.24, r * 0.34);
          ctx.restore();
        }
      }
      ctx.restore();
      return;
    }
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
      const { jump } = attackMotion({ step, phase, contact });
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

  return { drawPlayer, drawSwing };
})();

export const { drawPlayer, drawSwing } = sprites;
