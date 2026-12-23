"use strict";

const INK = "#151c22";
const IVORY = "#e7e0c5";
const FLASH = "#fff6dc";
const TAU = 2 * Math.PI;

const clamp = value => Math.min(1, Math.max(0, value));

function box(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

function shape(ctx, color, points, outline = null, thickness = 0.9) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
}

function ramp(ctx, x1, y1, x2, y2, colors) {
  const blend = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [index, color] of colors.entries()) blend.addColorStop(index / (colors.length - 1), color);
  return blend;
}

function oval(ctx, color, x, y, width, height, tilt = 0, outline = null) {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, tilt, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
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

const SHADE_PALETTES = [
  { edge: "#75666b", light: "#55505f", mid: "#363344", mantle: "#ad805d", mask: "#e4bd85" },
  { edge: "#5e726f", light: "#485e5d", mid: "#293e42", mantle: "#89997e", mask: "#c8d5a0" },
  { edge: "#74657a", light: "#584968", mid: "#3a3048", mantle: "#a68283", mask: "#dbafb2" }
];

function shadeFoot(ctx, x, y, palette, flash) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  shape(ctx, "#151724", [[-3, -6], [2, -6], [3, -4], [5, -2], [5, 1], [-3, 1], [-5, -1], [-5, -4]]);
  shape(ctx, flash ? FLASH : palette.mid, [[-3, -5], [2, -5], [3, -3], [4, -1], [3, 0], [-3, 0], [-4, -1], [-4, -3]]);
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
  shape(ctx, "#211c26", [[-5, -15], [7, -15], [9, -10 + opening], [3, -6 + opening], [-4, -7 + opening], [-6, -11]]);
  shape(ctx, "#887268", [[-5, -10 + opening], [7, -9 + opening], [3, -5 + opening], [-3, -6 + opening]]);
  box(ctx, palette.mask, -2, -8 + opening, 5, 1);
  if (opening > 1) {
    shape(ctx, "#77433e", [[-3, -9 + opening], [5, -9 + opening], [1, -7 + opening], [-2, -8 + opening]]);
    box(ctx, palette.mask, 2, -10 + opening, 1, 2);
  }
  const mask = side
    ? [[-4, -21], [3, -21], [9, -17], [8, -14], [5, -12], [2, -9], [-2, -12], [-5, -16]]
    : [[-7, -17], [-5, -21], [-2, -22], [1, -20], [6, -21], [8, -16], [5, -12], [1, -10], [-3, -11]];
  shape(ctx, palette.mantle, mask);
  shape(ctx, palette.mask, [[-5, -17], [-3, -20], [0, -19], [5, -19], [6, -16], [4, -14], [2, -15], [0, -13], [-3, -14]]);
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

// 1. Shade — masked shadow imp with staggered ears and hooked tail
function drawShade(ctx, { dx, dy, turn, push, bob, windup, reach, stride, bright, back, side, dead, variant }) {
  const palette = SHADE_PALETTES[variant] || SHADE_PALETTES[0];
  const ripple = Math.round(reach * 2 + dead * 2);
  const crumple = Math.round(dead * 8);
  const frontFoot = 5 + reach * 3;
  shadeFoot(ctx, frontFoot - stride * 2, -stride * 2 + reach * dy * 3, palette, bright);
  ctx.save();
  ctx.translate(Math.round(dx * push * turn), Math.round(bob + dy * push + windup * 2) + crumple);
  shape(ctx, "#141622", [[-8, -8], [-13, -8], [-16, -11], [-17, -11], [-16, -7], [-12, -4], [-7, -4]]);
  box(ctx, palette.edge, -15, -9, 2, 1);
  shape(ctx, "#141622", [[-11, -5], [-13, -9], [-12, -16], [-10, -21], [-11, -26 + crumple / 2],
    [-5, -24], [1, -25], [5, -24], [9, -28 + crumple / 2], [10, -23], [12, -20],
    [14 + ripple, -15], [14 + ripple, -10], [11, -6], [6, -3], [-6, -3]]);
  shape(ctx, bright ? IVORY : palette.mid, [[-10, -6], [-12, -9], [-11, -16], [-9, -20],
    [-10, -24 + crumple / 2], [-5, -23], [1, -24], [6, -23], [9, -25 + crumple / 2], [9, -22],
    [11, -20], [13 + ripple, -15], [13 + ripple, -11], [10, -7], [6, -4], [-6, -4]]);
  shape(ctx, bright ? FLASH : palette.light, [[-11, -15], [-9, -21], [-9, -24], [-5, -22],
    [-1, -23], [4, -23], [7, -22], [8, -24], [8, -20], [11, -18], [10, -15], [7, -14],
    [2, -16], [-4, -14], [-8, -11], [-11, -10]]);
  box(ctx, bright ? FLASH : palette.edge, -9, -20, 2, 2);
  box(ctx, bright ? FLASH : palette.edge, -4, -23, 4, 1);
  box(ctx, palette.light, -9, -8, 4, 1);
  box(ctx, palette.light, 8, -7, 2, 1);
  if (back) {
    shape(ctx, palette.mantle, [[3, -21], [6, -23], [8, -20], [7, -17], [4, -14], [2, -16], [4, -18]]);
    box(ctx, palette.mask, 5, -20, 2, 1);
    box(ctx, palette.edge, -4, -12, 5, 1);
    box(ctx, palette.light, -5, -10, 3, 1);
  } else {
    shadeMask(ctx, side, reach, palette, windup > 0.16 || reach > 0.4);
  }
  ctx.restore();
  shadeFoot(ctx, -5 + stride * 2, stride * 2 - reach * dy, palette, bright);
}

// 2. Runner — sleek crouched rust-amber hound-stalker with swept mane spines
function drawRunner(ctx, { stride, windup, reach, bright, back }) {
  const lean = windup * 3 - reach * 4;
  // Back & front loping legs
  line(ctx, INK, 4.2, [[-9, -6], [-13 - stride * 4, -2], [-15 - stride * 4, 0]]);
  line(ctx, "#8c5145", 2.1, [[-9, -6], [-13 - stride * 4, -2], [-14 - stride * 4, 0]]);
  line(ctx, INK, 4.2, [[6, -6], [10 + stride * 4 + reach * 4, -2], [13 + stride * 4 + reach * 4, 0]]);
  line(ctx, "#c67e5e", 2.1, [[6, -6], [10 + stride * 4 + reach * 4, -2], [12 + stride * 4 + reach * 4, 0]]);
  // Whip tail
  line(ctx, INK, 3.6, [[-11, -11], [-18, -14 - stride * 2], [-22, -11]]);
  line(ctx, "#ce8a64", 1.8, [[-11, -11], [-18, -14 - stride * 2], [-21, -11]]);
  // Sleek low body
  shape(ctx, bright ? FLASH : ramp(ctx, -12, -16, 12, -4, ["#d8946e", "#945247", "#5a3238"]),
    [[-13, -9], [-11, -15], [-3, -17], [7, -15], [13 + reach * 3, -11], [10, -5], [-9, -5]], INK, 1.1);
  // Swept-back mane spines
  shape(ctx, bright ? FLASH : "#f0b984", [[-10, -15], [-15, -20], [-6, -17], [-9, -22], [-1, -17], [2, -21], [5, -15]], INK, 0.8);
  // Pointed hound skull
  shape(ctx, bright ? FLASH : "#e8b384", [[5, -15 + lean * 0.2], [11, -18], [16 + reach * 3, -12], [13 + reach * 3, -7], [6, -8]], INK, 1);
  if (!back) {
    oval(ctx, windup > 0.2 ? "#fff4a8" : "#ffcb74", 11, -13, 1.7, 1.2);
    line(ctx, "#2c1b20", 1.1, [[11, -9], [15 + reach * 2, -9.5]]);
  }
}

// 3. Twin Runner — crimson-copper darting striker with forked crest and twin trailing sashes
function drawTwinRunner(ctx, { stride, windup, reach, bright, back, time }) {
  const flutter = Math.sin(time * 14) * 2;
  // Twin fluttering crimson tail ribbons
  line(ctx, INK, 3.4, [[-8, -13], [-17, -18 + flutter], [-23, -15 + flutter]]);
  line(ctx, "#e86b5e", 1.8, [[-8, -13], [-17, -18 + flutter], [-22, -15 + flutter]]);
  line(ctx, INK, 3.4, [[-9, -10], [-18, -11 - flutter], [-24, -8 - flutter]]);
  line(ctx, "#f4a46a", 1.6, [[-9, -10], [-18, -11 - flutter], [-23, -8 - flutter]]);
  // Agile crouched legs
  line(ctx, INK, 4, [[-6, -6], [-10 - stride * 4, -1], [-12 - stride * 4, 0]]);
  line(ctx, "#7a3242", 2, [[-6, -6], [-10 - stride * 4, -1], [-11 - stride * 4, 0]]);
  line(ctx, INK, 4, [[5, -6], [9 + stride * 4, -1], [12 + stride * 4, 0]]);
  line(ctx, "#c65956", 2, [[5, -6], [9 + stride * 4, -1], [11 + stride * 4, 0]]);
  // Compact angular torso
  shape(ctx, bright ? FLASH : ramp(ctx, -10, -21, 9, -5, ["#d85c58", "#893545", "#4c2233"]),
    [[-10, -10], [-8, -18], [0, -20], [9, -17], [11, -9], [4, -5], [-6, -5]], INK, 1.1);
  // Forked twin horn-crest
  shape(ctx, bright ? FLASH : "#ffbe7a", [[-5, -19], [-11, -27], [-2, -21], [2, -28], [6, -20]], INK, 0.9);
  // Paired forward wrist blades
  line(ctx, INK, 3.2, [[7, -11], [16 + reach * 5, -13], [19 + reach * 5, -11]]);
  line(ctx, "#ffd9a8", 1.5, [[7, -11], [16 + reach * 5, -13], [18 + reach * 5, -11]]);
  if (!back) {
    shape(ctx, "#231420", [[1, -17], [9, -17], [8, -13], [1, -14]]);
    box(ctx, windup > 0.2 ? "#fff6b2" : "#ff896c", 3, -16, 2, 1);
    box(ctx, windup > 0.2 ? "#fff6b2" : "#ff896c", 7, -16, 2, 1);
  }
}

// 4. Spitter — bulbous acid-green venom beetle with puffed throat sac
function drawSpitter(ctx, { stride, windup, reach, bright, back }) {
  for (const side of [-1, 1]) {
    const foot = side * (10 + stride * 2);
    line(ctx, INK, 4, [[side * 5, -6], [foot, -2], [foot + 2, 0]]);
    line(ctx, "#7b9b67", 2, [[side * 6, -7], [foot, -3], [foot + 1, -1]]);
  }
  oval(ctx, bright ? FLASH : ramp(ctx, -9, -21, 6, -3, ["#b6c77a", "#648258", "#304a42"]), -2, -11, 13, 9, -0.14, INK);
  shape(ctx, "#405c46", [[-12, -14], [-7, -20], [3, -19], [10, -15], [0, -14], [-5, -10]]);
  line(ctx, "#b0be78", 0.85, [[-10, -16], [-6, -18], [0, -18], [3, -16]]);
  if (!back) {
    const nose = 11 + reach * 3;
    oval(ctx, windup || reach ? "#dcf5a5" : "#7eaa70", 5, -12, 5 + windup * 2, 6, 0.5, INK);
    shape(ctx, "#243838", [[7, -14], [nose + 4, -12], [nose, -8], [7, -9]]);
    box(ctx, "#e5f597", 8, -14, 2, 1);
  }
}

// 5. Volley Spitter — wide horned mortar-beetle with tri-nozzle snout and amber barbs
function drawVolleySpitter(ctx, { stride, windup, reach, bright, back }) {
  for (const [legX, offset] of [[-11, -stride * 2], [-4, stride * 2], [5, -stride * 2], [11, stride * 2]]) {
    line(ctx, INK, 3.8, [[legX * 0.7, -6], [legX + offset, -2], [legX + offset + 1, 0]]);
    line(ctx, "#9e7c58", 1.8, [[legX * 0.7, -6], [legX + offset, -2]]);
  }
  // Wide ridged carapace
  shape(ctx, bright ? FLASH : ramp(ctx, -14, -24, 12, -4, ["#8da468", "#4d6754", "#2a3d3b"]),
    [[-15, -9], [-13, -18], [-5, -23], [6, -22], [14, -16], [13, -7], [-11, -5]], INK, 1.15);
  // Dorsal amber spines
  shape(ctx, "#f0a756", [[-10, -19], [-13, -25], [-5, -22], [-2, -28], [3, -22], [8, -26], [9, -19]], INK, 0.85);
  // Tri-barrel mortar snout
  if (!back) {
    const swell = windup * 2.5 + reach * 2;
    for (const [ny, rot] of [[-17, -0.3], [-12, 0], [-7, 0.25]]) {
      oval(ctx, bright ? FLASH : "#455a4c", 11 + swell * 0.6, ny, 4.5, 2.4, rot, INK);
      oval(ctx, windup > 0.2 ? "#ffe88a" : "#c7ef7c", 13 + swell * 0.6, ny, 1.7, 1.3);
    }
    box(ctx, "#ffcf74", 4, -18, 3, 2);
  }
}

// 6. Sap Sower — bloated ochre blight-crawler carrying glowing golden sap pods on its back
function drawSapSower(ctx, { stride, windup, bright, back, time }) {
  const pulse = Math.sin(time * 6) * 0.8 + windup * 2;
  for (const side of [-1, 1]) {
    line(ctx, INK, 4.2, [[side * 6, -5], [side * (10 + stride * 2), -1], [side * (11 + stride * 2), 0]]);
    line(ctx, "#665c3e", 2.1, [[side * 6, -5], [side * (10 + stride * 2), -1]]);
  }
  // Low mossy husk body
  oval(ctx, bright ? FLASH : ramp(ctx, -12, -16, 10, -2, ["#877e4e", "#56583b", "#313b31"]), 0, -9, 13.5, 7.5, 0, INK);
  // Three bulbous glowing sap-pods on its back
  for (const [px, py, r] of [[-6, -16, 4.8], [5, -15, 4.4], [-1, -20, 5.5]]) {
    oval(ctx, bright ? FLASH : "#c5d65c", px, py - pulse * 0.4, r + pulse * 0.25, r * 0.9 + pulse * 0.25, 0, INK);
    oval(ctx, "#f4faad", px - 1.3, py - 1.4 - pulse * 0.4, r * 0.35, r * 0.28);
  }
  if (!back) {
    oval(ctx, "#2c3426", 9, -9, 3.5, 2.8);
    box(ctx, windup > 0.2 ? "#fff3a6" : "#d8ee7c", 9, -11, 2, 2);
  }
}

// 7. Hexer — floating peaked-hood violet occultist with orbiting runic orb
function drawHexer(ctx, { windup, reach, bright, back, time }) {
  const glow = windup + reach;
  const orbitY = Math.sin(time * 5) * 2;
  shape(ctx, INK, [[-12, -9], [-8, -24], [0, -34], [8, -25], [12, -9], [6, -6], [2, -9], [-4, -5]]);
  shape(ctx, bright ? FLASH : ramp(ctx, -8, -32, 9, -8, ["#937bb3", "#645082", "#3b2e52"]),
    [[-10, -10], [-6, -24], [0, -31], [7, -23], [10, -10], [5, -8], [1, -11], [-4, -7]]);
  line(ctx, "#c6b0e4", 0.9, [[-7, -17], [-3, -24], [0, -28]]);
  shape(ctx, "#2c223e", [[-5, -16], [0, -25], [5, -17], [4, -10], [0, -12]]);
  // Orbiting arcane hex sphere
  oval(ctx, "#412f55", 9, -13 + orbitY, 4.6 + glow, 5.2 + glow, -0.19, INK);
  oval(ctx, glow > 0.35 ? "#fde0fb" : "#d495db", 9, -13.5 + orbitY, 2.3 + glow, 2.9 + glow, -0.19);
  if (!back) line(ctx, "#f5c2e6", 1.2, [[-3, -21], [0, -19.5], [3, -21]]);
}

// 8. Moss Mender — hovering verdant shrine spirit with leaf-wreath halo and healer censer
function drawMender(ctx, { windup, reach, bright, back, time }) {
  const pulse = Math.sin(time * 5) * 1.2 + (windup + reach) * 2.5;
  // Floating verdant leaf-wreath halo behind head
  oval(ctx, "rgba(155, 236, 152, 0.25)", 0, -25, 11 + pulse * 0.4, 11 + pulse * 0.4);
  line(ctx, "#66aa6b", 1.8, [[-9, -24], [-6, -32], [0, -35], [6, -32], [9, -24]]);
  // Pale linen & moss-green robes
  shape(ctx, bright ? FLASH : ramp(ctx, -8, -28, 8, -4, ["#9cc68e", "#4e805a", "#2b4d3e"]),
    [[-9, -7], [-7, -20], [0, -27], [7, -20], [9, -7], [4, -4], [0, -7], [-4, -4]], INK, 1.05);
  // White-gold apothecary stole
  shape(ctx, "#e7e5c6", [[-3, -21], [3, -21], [4, -7], [0, -10], [-4, -7]]);
  // Hooded face
  oval(ctx, bright ? FLASH : "#355343", 0, -23, 5.2, 5.2, 0, INK);
  if (!back) {
    box(ctx, "#d2ffbf", -3, -24, 2, 1.5);
    box(ctx, "#d2ffbf", 1, -24, 2, 1.5);
  }
  // Wooden censer staff + glowing emerald cross
  line(ctx, INK, 3.2, [[9, -6], [11, -27]]);
  line(ctx, "#a88656", 1.6, [[9, -6], [11, -27]]);
  oval(ctx, windup > 0.15 ? "#e0ffd4" : "#8be698", 11, -28, 3.6 + pulse * 0.3, 3.6 + pulse * 0.3, 0, "#2f5f42");
  line(ctx, "#ffffff", 1.4, [[9, -28], [13, -28]]);
  line(ctx, "#ffffff", 1.4, [[11, -30], [11, -26]]);
}

// 9. Ash Caster — hovering charred cinder warlock with ember crown and flame brazier-orb
function drawAshCaster(ctx, { windup, reach, bright, back, time }) {
  const flare = Math.sin(time * 9) * 1.3 + (windup + reach) * 2.8;
  // Tattered cinder-edged mantle
  shape(ctx, bright ? FLASH : ramp(ctx, -11, -30, 10, -4, ["#5a5258", "#353038", "#1d1a22"]),
    [[-12, -7], [-9, -22], [-4, -30], [4, -30], [9, -22], [12, -7], [7, -11], [3, -5], [-2, -10], [-7, -5]], INK, 1.15);
  // Glowing ember trim along lower hem
  line(ctx, "#e8783f", 1.3, [[-11, -8], [-7, -6], [-2, -10], [3, -6], [7, -11], [11, -8]]);
  // Twin smoldering horn-cowl
  shape(ctx, bright ? FLASH : "#4b4349", [[-6, -26], [-9, -35], [-2, -29], [2, -29], [9, -35], [6, -26]], INK, 0.95);
  // Cracked bone-ash mask
  shape(ctx, bright ? FLASH : "#b7aca4", [[-4, -25], [4, -25], [5, -18], [0, -15], [-5, -18]], INK, 0.9);
  if (!back) {
    box(ctx, "#ffae54", -3, -22, 2, 1.5);
    box(ctx, "#ffae54", 1, -22, 2, 1.5);
  }
  // Floating blazing brazier-orb
  oval(ctx, "rgba(255, 144, 64, 0.35)", 11, -16, 6 + flare * 0.5, 6 + flare * 0.5);
  oval(ctx, "#eb6f38", 11, -16, 3.6 + flare * 0.25, 4.4 + flare * 0.3, 0, INK);
  oval(ctx, "#ffeca6", 11, -17, 1.7 + flare * 0.15, 2.2 + flare * 0.15);
}

// 10. Warden — stout ironclad sentry with flat bucket helm and riveted rectangular tower shield
function drawWarden(ctx, { stride, reach, windup, bright, back, side }) {
  box(ctx, INK, -9 - stride * 2, -6, 6, 7);
  box(ctx, INK, 4 + stride * 2, -6, 6, 7);
  shape(ctx, bright ? FLASH : ramp(ctx, -12, -28, 12, -6, ["#728885", "#4c6262", "#2f4045"]),
    [[-13, -9], [-14, -20], [-8, -27], [8, -27], [14, -20], [12, -9], [7, -5], [-6, -5]], INK, 1.15);
  // Broad iron pauldrons
  oval(ctx, bright ? FLASH : "#8ea49c", -11, -21, 5, 4, -0.3, INK);
  oval(ctx, bright ? FLASH : "#8ea49c", 11, -21, 5, 4, 0.3, INK);
  // Flat-topped bucket helm
  shape(ctx, bright ? FLASH : "#9eb0a5", [[-6, -32], [6, -32], [7, -23], [-6, -23]], INK, 1.05);
  if (!back) line(ctx, windup > 0.3 ? "#ffcc8b" : "#242c30", 2, [[-4, -27], [side ? 6 : 5, -27]]);
  // Riveted rectangular tower shield
  const sx = (side ? 11 : 6) + reach * 4 - (back ? 14 : 0);
  ctx.save();
  ctx.translate(sx, -13);
  shape(ctx, bright ? FLASH : "#95a79b", [[-7, -10], [7, -10], [8, 8], [0, 11], [-7, 8]], INK, 1.15);
  line(ctx, "#d2d7b2", 1.1, [[-5, -8], [5, -8], [5, 6], [0, 8], [-5, 6], [-5, -8]]);
  box(ctx, "#465858", -1.5, -2, 3, 5);
  ctx.restore();
}

// 11. Stonebreaker — hunched granite brute with mossy boulder shoulders and massive stone maul
function drawStonebreaker(ctx, { stride, reach, windup, bright, back }) {
  box(ctx, INK, -11 - stride * 2, -6, 7, 7);
  box(ctx, INK, 4 + stride * 2, -6, 7, 7);
  // Hunched craggy boulder torso
  shape(ctx, bright ? FLASH : ramp(ctx, -14, -30, 12, -5, ["#8c9282", "#5d655b", "#38413d"]),
    [[-15, -10], [-16, -22], [-9, -30], [7, -29], [15, -21], [13, -9], [7, -5], [-8, -5]], INK, 1.2);
  // Moss cap on left shoulder
  shape(ctx, "#5b7d50", [[-15, -22], [-10, -30], [-2, -29], [-6, -22], [-12, -19]]);
  // Glowing rune fissures
  line(ctx, windup > 0.25 ? "#e5ff9c" : "#8fc474", 1.3, [[-6, -18], [-2, -14], [3, -17]]);
  // Low heavy brow
  shape(ctx, bright ? FLASH : "#9aa08e", [[-6, -28], [6, -28], [7, -21], [-5, -21]], INK, 1);
  if (!back) {
    box(ctx, windup > 0.25 ? "#f5ff9e" : "#b8e67e", -3, -25, 2, 1.5);
    box(ctx, windup > 0.25 ? "#f5ff9e" : "#b8e67e", 2, -25, 2, 1.5);
  }
  // Massive stone war-maul swung in front/overhead
  const lift = windup * -9 + reach * 8;
  line(ctx, INK, 4.2, [[6, -13], [15, -21 + lift]]);
  line(ctx, "#7a634b", 2.2, [[6, -13], [15, -21 + lift]]);
  shape(ctx, bright ? FLASH : "#7f8679", [[11, -28 + lift], [21, -26 + lift], [20, -16 + lift], [10, -18 + lift]], INK, 1.15);
  line(ctx, "#c6ceb6", 1, [[12, -26 + lift], [19, -25 + lift]]);
}

// 12. Elite Stonebreaker — larger volcanic basalt colossus with horned iron brow and molten cracks
function drawEliteStonebreaker(ctx, { stride, reach, windup, bright, back }) {
  box(ctx, INK, -12 - stride * 2, -7, 8, 8);
  box(ctx, INK, 4 + stride * 2, -7, 8, 8);
  // Towering jagged basalt body
  shape(ctx, bright ? FLASH : ramp(ctx, -16, -34, 14, -5, ["#5c5358", "#3a353c", "#211f26"]),
    [[-17, -10], [-18, -24], [-10, -34], [9, -34], [18, -23], [15, -10], [8, -5], [-8, -5]], INK, 1.25);
  // Glowing molten magma veins
  line(ctx, windup > 0.25 ? "#fff19e" : "#ff8946", 1.7, [[-11, -22], [-4, -18], [0, -11], [6, -19], [12, -21]]);
  line(ctx, "#ffba64", 1.1, [[-4, -26], [0, -21], [5, -26]]);
  // Horned dark-iron helm
  shape(ctx, "#b89062", [[-8, -32], [-14, -39], [-5, -34], [5, -34], [14, -39], [8, -32]], INK, 0.9);
  shape(ctx, bright ? FLASH : "#6f6468", [[-6, -33], [6, -33], [7, -25], [-6, -25]], INK, 1.05);
  if (!back) line(ctx, "#ffb85c", 1.9, [[-4, -29], [5, -29]]);
  // Molten spiked war-hammer
  const lift = windup * -10 + reach * 9;
  line(ctx, INK, 4.4, [[7, -15], [17, -25 + lift]]);
  line(ctx, "#5c4a46", 2.2, [[7, -15], [17, -25 + lift]]);
  shape(ctx, bright ? FLASH : "#4a434a", [[11, -32 + lift], [23, -30 + lift], [24, -23 + lift], [21, -18 + lift], [10, -20 + lift]], INK, 1.2);
  line(ctx, "#ff9b4f", 1.5, [[14, -29 + lift], [20, -25 + lift], [15, -21 + lift]]);
}

// 13. Belfry Lancer — tall narrow-waisted bronze-and-soot knight with plumed helm and couched lance
function drawBelfryLancer(ctx, { stride, reach, windup, bright, back, side }) {
  // Long armored greaves
  line(ctx, INK, 4.8, [[-4, -10], [-6 - stride * 3, -1]]);
  line(ctx, "#655a56", 2.6, [[-4, -10], [-6 - stride * 3, -1]]);
  line(ctx, INK, 4.8, [[4, -10], [6 + stride * 3, -1]]);
  line(ctx, "#8c7a69", 2.6, [[4, -10], [6 + stride * 3, -1]]);
  // Tall narrow waisted bronze cuirass & dark tabard
  shape(ctx, bright ? FLASH : "#352e34", [[-6, -15], [6, -15], [8, -5], [0, -7], [-8, -5]], INK, 0.9);
  shape(ctx, bright ? FLASH : ramp(ctx, -9, -30, 9, -12, ["#ad9068", "#6d5b4e", "#3c3537"]),
    [[-10, -25], [-7, -29], [7, -29], [10, -25], [6, -13], [-6, -13]], INK, 1.15);
  // Pointed belfry sallet helm + sweeping crimson-ash plume
  shape(ctx, "#c85b48", [[-3, -36], [-13, -38], [-17, -31], [-9, -32], [-4, -32]], INK, 0.85);
  shape(ctx, bright ? FLASH : "#baa078", [[-5, -29], [-4, -36], [3, -37], [7, -31], [4, -27], [-4, -27]], INK, 1.05);
  if (!back) line(ctx, windup > 0.25 ? "#ffe396" : "#252024", 1.7, [[-1, -32], [6, -31]]);
  // Small round bronze buckler
  oval(ctx, bright ? FLASH : "#9d815c", side ? -6 : -8, -19, 4.5, 5.5, 0.15, INK);
  oval(ctx, "#e0be82", side ? -6 : -8, -19, 1.6, 2);
  // Long couched bronze jousting lance extending forward!
  const thrust = reach * 9 - windup * 4;
  line(ctx, INK, 4.4, [[-8 + thrust, -18], [26 + thrust, -16]]);
  line(ctx, bright ? FLASH : "#d4b279", 2.4, [[-8 + thrust, -18], [25 + thrust, -16]]);
  shape(ctx, bright ? FLASH : "#f5deae", [[20 + thrust, -19], [31 + thrust, -16], [20 + thrust, -13]], INK, 0.9);
  // Vamplate handguard cone
  shape(ctx, "#78624c", [[4 + thrust, -21], [10 + thrust, -16], [4 + thrust, -12]], INK, 0.85);
}

// 14. Gate Warden (Floor 5 Boss) — massive horned bronze-and-iron gatekeeper with spiked tower shield
function drawGateWarden(ctx, { stride, reach, windup, bright, back, side }) {
  box(ctx, INK, -12 - stride * 2, -7, 8, 8);
  box(ctx, INK, 5 + stride * 2, -7, 8, 8);
  // Heavy iron-and-bronze torso
  shape(ctx, bright ? FLASH : ramp(ctx, -16, -34, 16, -6, ["#758982", "#475c5d", "#28363c"]),
    [[-16, -10], [-18, -23], [-10, -33], [10, -33], [18, -23], [16, -10], [8, -5], [-8, -5]], INK, 1.25);
  // Crenellated gate-post pauldrons
  shape(ctx, bright ? FLASH : "#a89268", [[-20, -20], [-20, -31], [-16, -31], [-16, -28], [-12, -28], [-12, -31], [-9, -31], [-9, -19]], INK, 1);
  shape(ctx, bright ? FLASH : "#a89268", [[9, -19], [9, -31], [12, -31], [12, -28], [16, -28], [16, -31], [20, -31], [20, -20]], INK, 1);
  // Horned iron helm
  shape(ctx, "#d8bd84", [[-7, -33], [-13, -41], [-5, -36], [5, -36], [13, -41], [7, -33]], INK, 0.95);
  shape(ctx, bright ? FLASH : "#9eab9b", [[-7, -35], [7, -35], [8, -25], [-7, -25]], INK, 1.1);
  if (!back) line(ctx, windup > 0.25 ? "#ffcf86" : "#22292d", 2.2, [[-5, -30], [side ? 7 : 6, -30]]);
  // Spiked heavy gate-shield
  const sx = (side ? 13 : 6) + reach * 5 - (back ? 16 : 0);
  ctx.save();
  ctx.translate(sx, -15);
  shape(ctx, bright ? FLASH : "#9ca795", [[-9, -12], [8, -12], [11, -5], [9, 7], [1, 13], [-8, 8]], INK, 1.2);
  line(ctx, "#e2d49c", 1.3, [[-6, -9], [6, -9], [7, 5], [1, 9], [-6, 5], [-6, -9]]);
  shape(ctx, "#e2d49c", [[8, -4], [14, -2], [8, 1]], INK, 0.8);
  box(ctx, "#4b5a58", -2, -3, 4, 6);
  ctx.restore();
}

// 15. Rootbinder (Floor 10 Boss) — towering briar-treant sovereign with antler crown & emerald core
function drawRootbinder(ctx, { windup, reach, bright, back, time }) {
  const sway = Math.sin(time * 3.5) * 1.5;
  const pulse = windup * 3 + reach * 2;
  // Writhing root-tendril base
  for (const [rx, ry, spread] of [[-12, -2, -16], [-5, -1, -7], [5, -1, 8], [12, -2, 16]]) {
    line(ctx, INK, 4.4, [[rx * 0.5, -12], [rx, -5], [spread, ry]]);
    line(ctx, "#5c4d3e", 2.2, [[rx * 0.5, -12], [rx, -5], [spread, ry]]);
  }
  // Towering twisted bark trunk
  shape(ctx, bright ? FLASH : ramp(ctx, -14, -40, 14, -8, ["#6e5c48", "#484237", "#2c2b27"]),
    [[-12, -10], [-14, -22], [-10, -34], [-4, -39], [5, -39], [11, -33], [14, -21], [11, -10]], INK, 1.25);
  // Mossy vine drapery
  shape(ctx, "#4c7a52", [[-13, -24], [-6, -32], [6, -31], [13, -23], [8, -18], [2, -23], [-5, -18]]);
  // Branching wooden antler crown
  line(ctx, INK, 4, [[-7, -36], [-15, -45 + sway * 0.4], [-19, -49]]);
  line(ctx, "#8a7254", 2, [[-7, -36], [-15, -45 + sway * 0.4], [-19, -49]]);
  line(ctx, "#8a7254", 1.8, [[-12, -42], [-10, -49]]);
  line(ctx, INK, 4, [[7, -36], [15, -45 - sway * 0.4], [19, -49]]);
  line(ctx, "#8a7254", 2, [[7, -36], [15, -45 - sway * 0.4], [19, -49]]);
  line(ctx, "#8a7254", 1.8, [[12, -42], [10, -49]]);
  // Pulsing emerald heartwood core
  oval(ctx, "rgba(160, 245, 132, 0.35)", 0, -22, 7 + pulse * 0.6, 8 + pulse * 0.6);
  oval(ctx, windup > 0.2 ? "#f2ffbd" : "#8ee67c", 0, -22, 4 + pulse * 0.35, 5.2 + pulse * 0.35, 0, INK);
  if (!back) {
    box(ctx, "#e6ffa8", -5, -33, 3, 2);
    box(ctx, "#e6ffa8", 2, -33, 3, 2);
  }
}

// 16. Tower Keeper (Floor 15 Boss) — gilded-iron colossus with lantern crown & furnace visor
function drawKeeper(ctx, { stride, reach, windup, bright, back, side }) {
  box(ctx, INK, -12 - stride * 2, -7, 8, 8);
  box(ctx, INK, 5 + stride * 2, -7, 8, 8);
  shape(ctx, bright ? FLASH : ramp(ctx, -16, -38, 16, -6, ["#806266", "#58434a", "#32262e"]),
    [[-16, -10], [-18, -22], [-10, -37], [10, -37], [18, -22], [15, -10], [8, -5], [-7, -5]], INK, 1.25);
  line(ctx, "#cf9d6c", 2.2, [[-13, -20], [-9, -29], [-5, -34], [5, -34], [12, -25]]);
  // Helmet + jagged lantern crown
  shape(ctx, bright ? FLASH : "#c79a6b", [[-7, -34], [-4, -40], [6, -40], [9, -33], [6, -30], [-4, -30]], INK, 1.1);
  shape(ctx, "#f0bd7a", [[-9, -39], [-11, -46], [-4, -42], [1, -48], [6, -42], [12, -46], [9, -39]], INK, 0.95);
  if (!back) line(ctx, windup > 0.25 ? "#ffe38e" : "#ff9b52", 2.2, [[-4, -35], [side ? 8 : 6, -35]]);
  // Ornate kite shield
  const sx = (side ? 13 : 6) + reach * 5 - (back ? 16 : 0);
  ctx.save();
  ctx.translate(sx, -17);
  shape(ctx, bright ? FLASH : "#c79b6b", [[-8, -11], [6, -12], [11, -5], [8, 6], [1, 13], [-7, 7]], INK, 1.2);
  line(ctx, "#f2c583", 1.2, [[-5, -7], [4, -8], [7, -4], [5, 4], [1, 8]]);
  box(ctx, "#5b444b", -1.5, -3, 3.5, 5);
  ctx.restore();
}

// 17. Glass Sentinel (Floor 20 Boss) — tall faceted prism-glass automaton with floating shards
function drawGlassSentinel(ctx, { stride, reach, windup, bright, back, side, time }) {
  const float = Math.sin(time * 4.5) * 1.8;
  box(ctx, INK, -10 - stride * 2, -6, 7, 7);
  box(ctx, INK, 4 + stride * 2, -6, 7, 7);
  // Faceted prism torso
  shape(ctx, bright ? FLASH : ramp(ctx, -14, -38, 14, -6, ["#6ca8a8", "#3c6870", "#223b45"]),
    [[-13, -11], [-16, -24], [-8, -37], [8, -37], [16, -24], [13, -11], [6, -5], [-6, -5]], INK, 1.2);
  // Inner refracted glass facet
  shape(ctx, "#99ded2", [[0, -35], [8, -23], [0, -10], [-7, -23]]);
  shape(ctx, "#d8fff6", [[0, -35], [0, -10], [-7, -23]]);
  // Floating detached prism shoulder shards
  shape(ctx, bright ? FLASH : "#b5f6ea", [[-20, -25 + float], [-15, -34 + float], [-12, -23 + float]], INK, 0.9);
  shape(ctx, bright ? FLASH : "#b5f6ea", [[20, -25 - float], [15, -34 - float], [12, -23 - float]], INK, 0.9);
  // Tall crystalline diamond spire head
  shape(ctx, bright ? FLASH : "#cbfff0", [[-8, -36], [0, -50], [9, -38], [5, -33], [-4, -33]], INK, 1.1);
  shape(ctx, "#7ebfb8", [[0, -48], [0, -33], [5, -33], [8, -38]]);
  if (!back) line(ctx, windup > 0.25 ? "#ffffff" : "#44d4c6", 2, [[-4, -38], [side ? 7 : 5, -38]]);
  // Translucent faceted prism shield
  const sx = (side ? 13 : 6) + reach * 4 - (back ? 16 : 0);
  ctx.save();
  ctx.translate(sx, -17);
  shape(ctx, bright ? FLASH : "#95d7cb", [[-7, -11], [5, -11], [10, -3], [6, 9], [-2, 12], [-8, 4]], INK, 1.15);
  shape(ctx, "#d9fff5", [[0, -7], [5, -1], [0, 6], [-5, -1]]);
  ctx.restore();
}

// 18. Ashen Regent (Floor 25 Boss) — crowned Bell-Sovereign in charred gilt plate with bell-crown & ember halo
function drawAshenRegent(ctx, { stride, reach, windup, bright, back, side, time, bossPhase }) {
  const glow = Math.sin(time * 6) * 1.4 + windup * 3 + bossPhase * 1.2;
  // Floating cracked ember-halo behind the crown
  ctx.save();
  ctx.strokeStyle = bossPhase >= 2 ? "#ffbe6b" : "#e37e47";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -40, 14 + glow * 0.35, Math.PI * 0.85, Math.PI * 2.15);
  ctx.stroke();
  ctx.restore();

  // Tattered cinder cape behind body
  shape(ctx, "#2c1d22", [[-18, -8], [-15, -31], [15, -31], [19, -8], [12, -12], [6, -5], [-1, -10], [-9, -5]], INK, 1);
  line(ctx, "#e8783e", 1.3, [[-17, -9], [-9, -6], [-1, -10], [6, -6], [12, -12], [18, -9]]);

  // Greaves
  box(ctx, INK, -11 - stride * 2, -7, 7, 8);
  box(ctx, INK, 4 + stride * 2, -7, 7, 8);

  // Regal charred-iron & darkened-gilt torso
  shape(ctx, bright ? FLASH : ramp(ctx, -16, -38, 16, -6, ["#5c4c50", "#382d33", "#20191e"]),
    [[-15, -11], [-17, -25], [-10, -37], [10, -37], [17, -25], [15, -11], [8, -6], [-8, -6]], INK, 1.25);
  // Gilded belfry-ribbed breastplate trim & blazing core slit
  line(ctx, "#d8a862", 1.8, [[-12, -24], [-7, -33], [0, -29], [7, -33], [12, -24]]);
  shape(ctx, windup > 0.25 ? "#fff1a8" : "#f08543", [[0, -29], [3.5, -21], [0, -14], [-3.5, -21]]);

  // Cracked bronze belfry-bell crown & hooded iron visage
  shape(ctx, bright ? FLASH : "#8b7256", [[-8, -36], [-10, -44], [-4, -49], [4, -49], [10, -44], [8, -36]], INK, 1.15);
  line(ctx, "#f0c878", 1.4, [[-9, -43], [9, -43]]);
  // Vertical crack glowing inside bell crown
  line(ctx, "#ffcf76", 1.4, [[1, -48], [-1, -44], [2, -39]]);
  if (!back) {
    shape(ctx, "#1b1419", [[-6, -37], [6, -37], [5, -31], [-5, -31]]);
    box(ctx, windup > 0.25 ? "#fff6b0" : "#ff9b4a", -4, -35, 3, 1.8);
    box(ctx, windup > 0.25 ? "#fff6b0" : "#ff9b4a", 1.5, -35, 3, 1.8);
  }

  // Blazing censer-halberd in back/weapon hand
  const swingLift = windup * -8 + reach * 10;
  line(ctx, INK, 4, [[-13, -10], [-19, -39 + swingLift]]);
  line(ctx, "#9c7e58", 2, [[-13, -10], [-19, -39 + swingLift]]);
  shape(ctx, bright ? FLASH : "#d8b074", [[-19, -42 + swingLift], [-27, -37 + swingLift], [-24, -28 + swingLift], [-18, -33 + swingLift]], INK, 0.95);
  oval(ctx, "#ff9946", -20, -43 + swingLift, 3.2 + glow * 0.2, 3.8 + glow * 0.2, 0, INK);
  oval(ctx, "#fff3b5", -20, -44 + swingLift, 1.5, 1.9);

  // Ribbed ash-bronze kite shield
  const sx = (side ? 14 : 7) + reach * 5 - (back ? 17 : 0);
  ctx.save();
  ctx.translate(sx, -17);
  shape(ctx, bright ? FLASH : "#6f5b52", [[-8, -12], [6, -12], [10, -4], [7, 7], [0, 14], [-7, 7]], INK, 1.2);
  line(ctx, "#e5b86c", 1.4, [[-5, -9], [4, -9], [7, -3], [4, 5], [0, 10], [-4, 5], [-5, -9]]);
  line(ctx, "#ff974a", 1.3, [[0, -8], [0, 8]]);
  ctx.restore();
}

// 19. Briar Leaper — crouched thorny moss-and-bark frog-predator with coiled hind legs and hooked spines
function drawBriarLeaper(ctx, { stride, windup, reach, bright, back }) {
  const crouch = windup * 3 - reach * 2;
  const spring = reach * 5 - windup * 2;
  // Coiled hind leaping legs
  shape(ctx, bright ? FLASH : "#3f5f3c",
    [[-12, -9 + crouch], [-16 - spring * 0.4, -3], [-9, 0], [-4, -4], [-7, -9 + crouch]], INK, 1.05);
  line(ctx, INK, 3.8, [[-11, -3], [-17 - stride * 3 - spring * 0.6, 0]]);
  line(ctx, "#6b8f4e", 1.9, [[-11, -3], [-17 - stride * 3 - spring * 0.6, 0]]);
  // Hooked front grasping claws
  line(ctx, INK, 3.6, [[6, -6 + crouch], [11 + stride * 2 + spring * 0.5, -2], [14 + spring * 0.5, 0]]);
  line(ctx, "#87ad5d", 1.8, [[6, -6 + crouch], [11 + stride * 2 + spring * 0.5, -2], [13 + spring * 0.5, 0]]);
  // Crouched moss-and-bark body
  shape(ctx, bright ? FLASH : ramp(ctx, -11, -18, 12, -3, ["#88b05e", "#4b6e44", "#322b25"]),
    [[-12, -7 + crouch], [-10, -16 + crouch], [-1, -19 + crouch], [9, -16 + crouch],
      [14 + spring * 0.4, -10 + crouch], [10, -4 + crouch * 0.4], [-9, -3]], INK, 1.1);
  // Bark ridge plates
  shape(ctx, "#4a382e", [[-9, -12 + crouch], [-4, -16 + crouch], [3, -15 + crouch], [7, -11 + crouch], [0, -10 + crouch]]);
  // Hooked dorsal briar spines
  shape(ctx, bright ? FLASH : "#c9df86",
    [[-9, -15 + crouch], [-13, -22 + crouch], [-5, -17 + crouch], [-4, -24 + crouch],
      [1, -17 + crouch], [4, -22 + crouch], [6, -15 + crouch]], INK, 0.85);
  if (!back) {
    // Wide thorny maw & amber predator eye
    oval(ctx, windup > 0.2 ? "#fff09c" : "#ffbf58", 8, -13 + crouch, 2.2, 1.7, 0, INK);
    box(ctx, "#231917", 8, -14 + crouch, 1.4, 1.2);
    line(ctx, "#221b18", 1.5, [[6, -8 + crouch], [13 + spring * 0.4, -8.5 + crouch]]);
    shape(ctx, "#e8ebcf", [[9, -8 + crouch], [10.5, -10 + crouch], [11.5, -8 + crouch]]);
  }
}

// 20. Aegis Knight — heavy steel-and-sapphire templar with crest helm and broad rune-etched kite shield
function drawAegisKnight(ctx, { stride, reach, windup, bright, back, side }) {
  // Armored steel greaves
  box(ctx, INK, -8 - stride * 2, -6, 6, 7);
  box(ctx, "#4c627c", -7 - stride * 2, -5, 4, 5);
  box(ctx, INK, 3 + stride * 2, -6, 6, 7);
  box(ctx, "#6882a2", 4 + stride * 2, -5, 4, 5);
  // Sapphire tabard skirt beneath armor
  shape(ctx, bright ? FLASH : "#29529e", [[-8, -13], [8, -13], [9, -4], [0, -6], [-9, -4]], INK, 0.95);
  line(ctx, "#dce8f5", 1.1, [[0, -13], [0, -6]]);
  // Broad steel templar torso
  shape(ctx, bright ? FLASH : ramp(ctx, -12, -30, 12, -10, ["#b8c9dc", "#68809c", "#34445a"]),
    [[-12, -11], [-14, -22], [-8, -29], [8, -29], [14, -22], [12, -11], [6, -9], [-6, -9]], INK, 1.15);
  // Angled sapphire-trimmed pauldrons
  shape(ctx, bright ? FLASH : "#9db3c9", [[-15, -20], [-14, -28], [-7, -27], [-8, -19]], INK, 0.95);
  shape(ctx, bright ? FLASH : "#9db3c9", [[15, -20], [14, -28], [7, -27], [8, -19]], INK, 0.95);
  line(ctx, "#4f8df5", 1.5, [[-14, -24], [-8, -23]]);
  line(ctx, "#4f8df5", 1.5, [[8, -23], [14, -24]]);
  // Short silver templar blade behind/beside shoulder
  const bladeLift = windup * -6 + reach * 7;
  line(ctx, INK, 3.6, [[-10, -15], [-16, -29 + bladeLift]]);
  line(ctx, "#dce8f5", 1.8, [[-10, -15], [-16, -29 + bladeLift]]);
  // Pointed crest helm with tall sapphire plume (distinct from Warden's flat bucket helm)
  shape(ctx, bright ? FLASH : "#356bd0", [[-2, -37], [-11, -41], [-14, -33], [-6, -33], [0, -35]], INK, 0.9);
  shape(ctx, bright ? FLASH : "#c0d1e2", [[-6, -28], [-5, -36], [0, -39], [6, -35], [7, -27], [0, -24]], INK, 1.05);
  if (!back) {
    line(ctx, windup > 0.25 ? "#a6e6ff" : "#1f2a38", 1.9, [[-3, -31], [side ? 6 : 5, -31]]);
    line(ctx, "#e8d294", 1.1, [[0, -38], [0, -26]]);
  }
  // Broad rune-etched sapphire-and-steel kite shield
  const sx = (side ? 11 : 6) + reach * 4 - (back ? 15 : 0);
  ctx.save();
  ctx.translate(sx, -15);
  shape(ctx, bright ? FLASH : "#8ca4be", [[-8, -12], [8, -12], [10, -4], [7, 7], [0, 13], [-7, 7]], INK, 1.2);
  shape(ctx, bright ? FLASH : "#26509a", [[-5.5, -9.5], [5.5, -9.5], [7, -3.5], [4.5, 5], [0, 9.5], [-4.5, 5]], "#dce8f5", 0.95);
  // Glowing etched diamond-cross rune
  const runeGlow = windup > 0.2 ? "#d8fbff" : "#78d2ff";
  line(ctx, runeGlow, 1.4, [[0, -7], [0, 6.5]]);
  line(ctx, runeGlow, 1.3, [[-4.5, -1.5], [4.5, -1.5]]);
  shape(ctx, "#ffffff", [[0, -3.8], [2.4, -1.5], [0, 0.8], [-2.4, -1.5]]);
  ctx.restore();
}

// 21. Gloom Stalker — hooded violet-black phantom assassin with jagged twin daggers and trailing shadow wisps
function drawGloomStalker(ctx, { stride, windup, reach, bright, back, time }) {
  const wisp = Math.sin(time * 12) * 2.2;
  const lean = windup * -3 + reach * 5;
  // Trailing shadow wisps behind cloak
  shape(ctx, "rgba(62, 42, 92, 0.65)",
    [[-6, -12], [-18, -17 + wisp], [-23, -13 + wisp], [-14, -7], [-21, -5 - wisp], [-9, -3]]);
  line(ctx, "#9e72d8", 1.2, [[-11, -13], [-19, -15 + wisp]]);
  line(ctx, "#7a52b0", 1.1, [[-11, -7], [-18, -5 - wisp]]);
  // Agile crouched legs
  line(ctx, INK, 3.6, [[-4, -6], [-8 - stride * 4, -1], [-10 - stride * 4, 0]]);
  line(ctx, "#35264a", 1.8, [[-4, -6], [-8 - stride * 4, -1]]);
  line(ctx, INK, 3.6, [[4, -6], [8 + stride * 4, -1], [11 + stride * 4, 0]]);
  line(ctx, "#4f386e", 1.8, [[4, -6], [8 + stride * 4, -1]]);
  // Hunched tattered violet-black cloak
  shape(ctx, bright ? FLASH : ramp(ctx, -10, -28, 10, -4, ["#5a3f78", "#302242", "#181320"]),
    [[-10, -6], [-11, -18], [-5, -27], [3 + lean * 0.25, -28], [10 + lean * 0.2, -19], [9, -7], [3, -5], [-4, -8]], INK, 1.1);
  // Swept pointed phantom hood & scarf tail
  shape(ctx, bright ? FLASH : "#422f5c",
    [[-5, -24], [-13, -30 + wisp * 0.4], [-3, -29], [5, -28], [8, -20], [1, -18]], INK, 0.95);
  // Back jagged dagger
  const backSwing = windup * -4 + reach * 6;
  line(ctx, INK, 3, [[2, -14], [12 + backSwing, -18]]);
  shape(ctx, bright ? FLASH : "#d8c4f5",
    [[7 + backSwing, -17], [17 + backSwing, -21], [13 + backSwing, -15], [16 + backSwing, -14], [8 + backSwing, -14]], INK, 0.75);
  // Front jagged dagger
  const frontSwing = reach * 8 - windup * 3;
  line(ctx, INK, 3.2, [[4, -10], [14 + frontSwing, -11]]);
  shape(ctx, bright ? FLASH : "#f0e2ff",
    [[9 + frontSwing, -12], [20 + frontSwing, -11], [14 + frontSwing, -8], [16 + frontSwing, -7], [9 + frontSwing, -8]], INK, 0.8);
  if (!back) {
    shape(ctx, "#120d1a", [[-1, -24], [7, -24], [6, -18], [0, -19]]);
    box(ctx, windup > 0.2 ? "#ffffff" : "#ee8aff", 1.5, -22, 2, 1.3);
    box(ctx, windup > 0.2 ? "#ffffff" : "#ee8aff", 4.5, -22, 2, 1.3);
  }
}

// 22. Prism Sniper — slender hovering teal-crystal marksman with long leveled crystalline rail-bow
function drawPrismSniper(ctx, { windup, reach, bright, back, time }) {
  const pulse = Math.sin(time * 7) * 0.8;
  // Floating detached prism wing shards
  shape(ctx, bright ? FLASH : "#7ee6e4", [[-15, -21 + pulse], [-10, -29 + pulse], [-8, -19 + pulse]], INK, 0.85);
  shape(ctx, bright ? FLASH : "#7ee6e4", [[-13, -12 - pulse], [-9, -18 - pulse], [-8, -11 - pulse]], INK, 0.8);
  // Slender floating tapered robe & crystal plates
  shape(ctx, bright ? FLASH : ramp(ctx, -6, -34, 6, -4, ["#72d6d6", "#2f7480", "#1a3842"]),
    [[-6, -9], [-7, -22], [-3, -31], [3, -31], [7, -22], [5, -9], [0, -3]], INK, 1.05);
  shape(ctx, "#c8fffc", [[0, -28], [3, -19], [0, -11], [-3, -19]]);
  // Faceted diamond crown-hood
  shape(ctx, bright ? FLASH : "#a4f2ee", [[-5, -30], [0, -40], [6, -31], [3, -27], [-3, -27]], INK, 1);
  if (!back) line(ctx, windup > 0.2 ? "#ffffff" : "#66fff2", 1.8, [[-2, -32], [5, -32]]);
  // Long leveled crystalline rail-bow / lens lance
  const recoil = reach * -3 + windup * 1.5;
  line(ctx, INK, 4, [[-4 + recoil, -19], [23 + recoil, -19]]);
  line(ctx, bright ? FLASH : "#78dde0", 2.1, [[-4 + recoil, -19], [23 + recoil, -19]]);
  // Transverse crystal rail-bow arms
  shape(ctx, bright ? FLASH : "#a8f7f2", [[12 + recoil, -19], [9 + recoil, -29], [15 + recoil, -24]], INK, 0.85);
  shape(ctx, bright ? FLASH : "#a8f7f2", [[12 + recoil, -19], [9 + recoil, -9], [15 + recoil, -14]], INK, 0.85);
  // Focusing bowstring / rail energy line
  line(ctx, "#e6ffff", 0.9, [[9 + recoil, -28], [1 + recoil, -19], [9 + recoil, -10]]);
  // Tip focusing lens & charge flare
  const flare = Math.max(0.6, 1.8 + windup * 2.2 + reach * 2.4);
  oval(ctx, "rgba(128, 255, 250, 0.42)", 24 + recoil, -19, flare + 1.8, flare + 1.8);
  oval(ctx, windup > 0.25 || reach > 0.2 ? "#ffffff" : "#b8fffc", 24 + recoil, -19, flare * 0.75, flare * 0.75);
}

// 23. Briar Guard — compact moss-plated shield sentry with short halberd & oak-iron buckler
function drawBriarGuard(ctx, { stride, reach, windup, bright, back, side }) {
  box(ctx, INK, -7 - stride * 2, -5, 5, 6);
  box(ctx, INK, 2 + stride * 2, -5, 5, 6);
  // Short stout moss-iron body
  shape(ctx, bright ? FLASH : ramp(ctx, -10, -24, 10, -5, ["#7b9472", "#4b644e", "#2b3d35"]),
    [[-10, -7], [-11, -17], [-6, -23], [6, -23], [11, -17], [10, -7], [5, -4], [-5, -4]], INK, 1.1);
  // Moss shoulder growth
  shape(ctx, "#669254", [[-11, -18], [-6, -24], [0, -22], [-5, -15]]);
  // Rounded mossy iron cap helm
  shape(ctx, bright ? FLASH : "#8ca18e", [[-6, -22], [-5, -28], [0, -30], [5, -28], [6, -22]], INK, 1);
  if (!back) {
    line(ctx, "#222c26", 1.7, [[-3, -24], [side ? 5 : 4, -24]]);
    box(ctx, windup > 0.25 ? "#ffe396" : "#a8d87a", 1, -25, 2, 1);
  }
  // Short stout halberd in back hand
  const thrust = reach * 6 - windup * 3;
  line(ctx, INK, 3.6, [[-9 + thrust * 0.5, -5], [-11 + thrust, -28]]);
  line(ctx, "#8c6946", 1.8, [[-9 + thrust * 0.5, -5], [-11 + thrust, -28]]);
  shape(ctx, bright ? FLASH : "#b4c2b2",
    [[-11 + thrust, -31], [-7 + thrust, -27], [-11 + thrust, -21], [-17 + thrust, -25]], INK, 0.85);
  // Round oak-iron buckler
  const sx = (side ? 10 : 6) + reach * 3 - (back ? 12 : 0);
  oval(ctx, bright ? FLASH : "#8d6442", sx, -12, 6.2, 6.8, 0.1, INK);
  oval(ctx, "#567d4c", sx - 1.5, -15, 2.8, 2.1);
  oval(ctx, "#99a998", sx, -12, 2.2, 2.4, 0, INK);
}

// 24. Spore Bulb — stationary bulbous chartreuse-and-violet flora pod rooted in thorny leaves
function drawSporeBulb(ctx, { windup, reach, bright, time }) {
  const breath = Math.sin(time * 4.5) * 0.7;
  const swell = windup * 2.5 + reach * 1.8;
  // Splayed thorny leaf base
  shape(ctx, bright ? FLASH : "#2f5738", [[-13, -1], [-16, -7], [-8, -6], [-1, -2]], INK, 0.9);
  shape(ctx, bright ? FLASH : "#3c6c42", [[13, -1], [16, -7], [8, -6], [1, -2]], INK, 0.9);
  shape(ctx, bright ? FLASH : "#568a4f", [[-7, 0], [0, -7], [7, 0], [0, 2]], INK, 0.85);
  // Sharp thorns on leaves
  shape(ctx, "#d4e69a", [[-13, -5], [-16, -9], [-11, -6]]);
  shape(ctx, "#d4e69a", [[13, -5], [16, -9], [11, -6]]);
  // Bulbous chartreuse-and-violet flora pod
  const rx = Math.max(4, 10.5 + breath * 0.5 + swell * 0.65);
  const ry = Math.max(4, 11.5 - breath * 0.4 + swell * 0.55);
  oval(ctx, bright ? FLASH : ramp(ctx, -9, -24, 9, -4, ["#e2f77e", "#95be42", "#4e6d36"]), 0, -13, rx, ry, 0, INK);
  // Violet flora ribs & spore mottling
  oval(ctx, "#7a4494", -5, -13, 3.1, 2.5, -0.3);
  oval(ctx, "#9e62ba", 4.5, -15, 2.6, 2.1, 0.4);
  oval(ctx, "#66347d", 1.5, -9, 2.2, 1.7);
  // Glowing pulsing spore crown at apex
  const crownR = Math.max(1.2, 4.2 + breath * 0.5 + swell * 0.4);
  shape(ctx, bright ? FLASH : "#a264c2", [[-6, -22 - swell * 0.3], [-4, -27], [0, -23], [4, -27], [6, -22 - swell * 0.3]], INK, 0.85);
  oval(ctx, "rgba(232, 255, 148, 0.45)", 0, -25 - swell * 0.3, crownR + 2.5, crownR * 0.7 + 1.5);
  oval(ctx, windup > 0.2 ? "#ffffff" : "#f4ffad", 0, -25 - swell * 0.3, crownR * 0.75, crownR * 0.55);
}

// 25. Thorn Lasher — sinuous green-and-crimson briar whip-stalker with barbed vine lash
function drawThornLasher(ctx, { stride, windup, reach, bright, back, time }) {
  const sway = Math.sin(time * 5.2) * 2.2;
  const lashReach = reach * 12 - windup * 6;
  // Rooted thorny base clump
  shape(ctx, bright ? FLASH : "#2d4c34", [[-10, 0], [-6, -7], [5, -7], [10, 0]], INK, 1);
  // Sinuous curved vine torso stalk
  line(ctx, INK, 7.6, [[0, -4], [-5 + sway * 0.5, -14], [3 + sway * 0.8, -23], [6 - windup * 4 + reach * 3, -30]]);
  line(ctx, bright ? FLASH : "#4f844d", 4.6, [[0, -4], [-5 + sway * 0.5, -14], [3 + sway * 0.8, -23], [6 - windup * 4 + reach * 3, -30]]);
  line(ctx, "#90c46c", 1.4, [[-1, -5], [-5 + sway * 0.5, -14], [2 + sway * 0.8, -23]]);
  // Barbed crimson briar whip-vine arching forward
  const tipX = 16 + lashReach + stride * 2;
  const tipY = -12 - windup * 8 + reach * 3;
  const whipPts = [[2 + sway * 0.6, -18], [9 + lashReach * 0.4, -27 - windup * 5], [14 + lashReach * 0.75, -20 - windup * 4], [tipX, tipY]];
  line(ctx, INK, 3.8, whipPts);
  line(ctx, bright ? FLASH : "#cc4450", 1.9, whipPts);
  // Sharp barbed thorns along lash
  shape(ctx, "#f07c82", [[whipPts[1][0], whipPts[1][1] - 1], [whipPts[1][0] - 2, whipPts[1][1] - 6], [whipPts[1][0] + 3, whipPts[1][1] - 1]]);
  shape(ctx, "#f07c82", [[tipX - 3, tipY - 2], [tipX + 4, tipY + 1], [tipX - 1, tipY + 3]], INK, 0.75);
  // Crimson blossom-maw head
  const hx = 6 - windup * 4 + reach * 3;
  const hy = -30;
  shape(ctx, bright ? FLASH : "#b53644",
    [[hx - 6, hy - 2], [hx - 3, hy - 7], [hx + 6, hy - 5], [hx + 8, hy], [hx + 4, hy + 4], [hx - 4, hy + 3]], INK, 1);
  if (!back) {
    shape(ctx, "#e8f2c8", [[hx + 3, hy - 3], [hx + 7, hy - 1], [hx + 3, hy + 1]]);
    oval(ctx, "#ffe894", hx + 1, hy - 3, 1.3, 1.1);
  }
}

// 26. Lantern Wisp — floating amber-gold iron foundry spirit-lantern with trailing flame ribbons
function drawLanternWisp(ctx, { windup, reach, bright, time }) {
  const wave = Math.sin(time * 9) * 2.5;
  const glow = Math.max(0.5, 1 + windup * 0.6 + reach * 0.5);
  // Trailing spirit-flame ribbons behind lantern
  line(ctx, "rgba(255, 146, 54, 0.6)", 3.8, [[-4, -14], [-14, -17 + wave], [-22, -13 - wave * 0.7]]);
  line(ctx, "#ffd470", 1.7, [[-4, -14], [-13, -16 + wave], [-20, -13 - wave * 0.7]]);
  line(ctx, "rgba(255, 120, 40, 0.5)", 2.8, [[-3, -9], [-12, -8 - wave], [-18, -5 + wave * 0.5]]);
  // Soft amber aura glow
  oval(ctx, "rgba(255, 178, 72, 0.28)", 0, -18, 12 * glow, 13 * glow);
  // Suspension ring at top
  ctx.strokeStyle = "#b88a50";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -33, 3.2, 0, TAU);
  ctx.stroke();
  // Foundry lantern roof cap
  shape(ctx, bright ? FLASH : "#4a4044", [[-9, -26], [-5, -31], [5, -31], [9, -26]], INK, 1.05);
  line(ctx, "#d8a862", 1.1, [[-7, -26.5], [7, -26.5]]);
  // Blazing spirit flame glass core
  shape(ctx, bright ? FLASH : "#ff9b34", [[-6, -26], [6, -26], [5, -12], [-5, -12]], INK, 1);
  oval(ctx, "#fff3b8", 0, -19, Math.max(1.5, 3.1 * glow * 0.85), Math.max(2, 5.2 + wave * 0.3));
  // Dark iron cage bars over glowing core
  line(ctx, "#2c262a", 1.5, [[-6, -26], [-5, -12]]);
  line(ctx, "#2c262a", 1.5, [[6, -26], [5, -12]]);
  line(ctx, "#2c262a", 1.4, [[0, -26], [0, -12]]);
  // Bottom foundry iron saucer base
  shape(ctx, bright ? FLASH : "#4a4044", [[-7, -12], [7, -12], [4, -8], [-4, -8]], INK, 1);
}

// 27. Cinder Hound — lean charred-iron & magma hound with blazing spine ridges
function drawCinderHound(ctx, { stride, windup, reach, bright, back, time }) {
  const flare = Math.sin(time * 13) * 1.4 + windup * 2.5;
  const lunge = reach * 4 - windup * 2;
  // Trailing ember-smoke whip tail
  line(ctx, INK, 3.2, [[-12, -10], [-19, -15 + flare * 0.4], [-24, -13]]);
  line(ctx, "#ff8c3a", 1.5, [[-12, -10], [-19, -15 + flare * 0.4], [-23, -13]]);
  // Lean iron clawed legs
  line(ctx, INK, 3.6, [[-8, -6], [-12 - stride * 4, -2], [-14 - stride * 4, 0]]);
  line(ctx, "#52464b", 1.8, [[-8, -6], [-12 - stride * 4, -2], [-13 - stride * 4, 0]]);
  line(ctx, INK, 3.6, [[6, -6], [10 + stride * 4 + lunge, -2], [13 + stride * 4 + lunge, 0]]);
  line(ctx, "#7a6868", 1.8, [[6, -6], [10 + stride * 4 + lunge, -2], [12 + stride * 4 + lunge, 0]]);
  // Blazing spine flame ridges along back
  shape(ctx, bright ? FLASH : "#ff7e2e",
    [[-10, -12], [-12, -18 - flare * 0.5], [-6, -15], [-4, -23 - flare * 0.7],
      [1, -16], [5, -21 - flare * 0.5], [8, -14]], INK, 0.8);
  shape(ctx, "#ffe68c", [[-7, -14], [-4, -19 - flare * 0.4], [-1, -15], [4, -18 - flare * 0.3], [6, -14]]);
  // Lean angular charred-iron body
  shape(ctx, bright ? FLASH : ramp(ctx, -12, -16, 12, -4, ["#64565a", "#383036", "#1f1b20"]),
    [[-13, -8], [-11, -14], [-1, -15], [9, -13], [14 + lunge, -10], [10, -5], [-9, -5]], INK, 1.1);
  // Glowing molten rib-seam cracks
  line(ctx, windup > 0.2 ? "#fff09c" : "#ff9b42", 1.2, [[-7, -9], [-2, -7], [4, -9]]);
  // Forged iron wolf-skull head
  shape(ctx, bright ? FLASH : "#5a4d52",
    [[6, -14], [11, -18], [18 + lunge, -12], [14 + lunge, -7], [7, -8]], INK, 1);
  if (!back) {
    box(ctx, "#ffea94", 11, -14, 2.2, 1.5);
    line(ctx, "#ff9938", 1.3, [[11, -9.5], [16 + lunge, -10]]);
  }
}

// 28. Mirror Shard — stationary floating diamond prism turret with orbiting glass slivers and bright core
function drawMirrorShard(ctx, { windup, reach, bright, time }) {
  const pulse = Math.sin(time * 6) * 0.9 + windup * 2 + reach * 2;
  // Back orbiting glass sliver
  for (let i = 0; i < 3; i++) {
    const a = time * 2.2 + (i * TAU) / 3;
    const ox = Math.cos(a) * 14;
    const oy = -18 + Math.sin(a) * 5;
    if (Math.sin(a) < 0) {
      shape(ctx, bright ? FLASH : "#a8f2f5", [[ox, oy - 4], [ox + 2.5, oy], [ox, oy + 4], [ox - 2.5, oy]], INK, 0.75);
    }
  }
  // Primary elongated octahedron diamond prism
  shape(ctx, bright ? FLASH : ramp(ctx, -9, -33, 9, -3, ["#d8ffff", "#6ec8d4", "#275766"]),
    [[0, -34], [9, -18], [0, -3], [-9, -18]], INK, 1.15);
  // Crisp faceted prism highlights
  shape(ctx, "#e8ffff", [[0, -33], [0, -18], [-8, -18]]);
  shape(ctx, "rgba(210, 180, 255, 0.5)", [[0, -33], [8, -18], [0, -18]]);
  shape(ctx, "#469aa8", [[0, -18], [8, -18], [0, -4]]);
  // Bright refracting central core
  const coreR = Math.max(1.2, 3.2 + pulse * 0.45);
  oval(ctx, "rgba(210, 255, 255, 0.5)", 0, -18, coreR + 2.5, coreR + 2.5);
  oval(ctx, "#ffffff", 0, -18, coreR * 0.8, coreR * 0.8);
  // Front orbiting glass slivers
  for (let i = 0; i < 3; i++) {
    const a = time * 2.2 + (i * TAU) / 3;
    const ox = Math.cos(a) * 14;
    const oy = -18 + Math.sin(a) * 5;
    if (Math.sin(a) >= 0) {
      shape(ctx, bright ? FLASH : "#d8ffff", [[ox, oy - 4.2], [ox + 2.6, oy], [ox, oy + 4.2], [ox - 2.6, oy]], INK, 0.75);
    }
  }
}

// 29. Choir Acolyte — hovering ash-and-gilt hooded cantor with tall bell-staff and pale healing halo
function drawChoirAcolyte(ctx, { windup, reach, bright, back, time }) {
  const pulse = Math.sin(time * 5.2) * 1.1 + (windup + reach) * 2.2;
  // Pale healing halo behind hood
  oval(ctx, "rgba(246, 232, 182, 0.25)", 0, -29, 10 + pulse * 0.35, 10 + pulse * 0.35);
  ctx.strokeStyle = windup > 0.15 ? "#fff6c8" : "#e8d292";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -34, 7.5, 2.3, -0.08, 0, TAU);
  ctx.stroke();
  // Slender hovering ash-and-gilt robes
  shape(ctx, bright ? FLASH : ramp(ctx, -8, -30, 8, -4, ["#72686c", "#473f46", "#262127"]),
    [[-8, -7], [-7, -21], [0, -30], [7, -21], [8, -7], [4, -4], [0, -8], [-4, -4]], INK, 1.05);
  // Gilt liturgical stole & hem trim
  shape(ctx, "#d8b46c", [[-2.5, -22], [2.5, -22], [3, -7], [0, -10], [-3, -7]]);
  line(ctx, "#d8b46c", 1.1, [[-7, -8], [0, -10], [7, -8]]);
  // Peaked ash hood & dark recessed face
  shape(ctx, bright ? FLASH : "#564d52", [[-5.5, -22], [-4.5, -29], [0, -33], [4.5, -29], [5.5, -22]], INK, 0.95);
  if (!back) {
    oval(ctx, "#211b21", 0, -25, 3.8, 3.6);
    box(ctx, "#f5efc8", -2.2, -25.5, 1.5, 1.2);
    box(ctx, "#f5efc8", 0.9, -25.5, 1.5, 1.2);
  }
  // Tall gilt bell-staff with swinging bell
  const sway = Math.sin(time * 7) * 1.3 + reach * 2;
  line(ctx, INK, 3.2, [[9, -6], [11, -33]]);
  line(ctx, "#cca25a", 1.5, [[9, -6], [11, -33]]);
  shape(ctx, bright ? FLASH : "#e6c478",
    [[11, -34], [14 + sway * 0.3, -29], [15.5 + sway * 0.5, -26], [7 + sway * 0.5, -26], [8.5 + sway * 0.3, -29]], INK, 0.85);
  oval(ctx, windup > 0.2 ? "#ffffff" : "#f6e5aa", 11.2 + sway * 0.5, -25.5, 1.6, 1.6);
}

// 30. Belfry Shade — ghostly soot-and-ember belfry assassin with cracked mask and curved blade
function drawBelfryShade(ctx, { windup, reach, bright, back, time }) {
  const drift = Math.sin(time * 8) * 1.8;
  // Shredded hovering soot-and-ember cloak
  shape(ctx, bright ? FLASH : ramp(ctx, -10, -29, 10, -4, ["#5a4d52", "#342b33", "#19151c"]),
    [[-10, -7], [-11, -18], [-6, -28], [5, -28], [10, -18], [9, -8],
      [6, -4 + drift * 0.4], [2, -9], [-2, -3 - drift * 0.4], [-6, -9]], INK, 1.1);
  // Smoldering ember hem glow
  line(ctx, "#e87038", 1.3, [[-9, -8], [-6, -9], [-2, -4 - drift * 0.4], [2, -9], [6, -5 + drift * 0.4], [9, -8]]);
  // Cracked pale belfry mask
  shape(ctx, bright ? FLASH : "#dfd1c4", [[-4.5, -27], [4.5, -27], [5.5, -20], [0, -16], [-5.5, -20]], INK, 0.95);
  // Glowing ember crack running down mask
  line(ctx, "#ff8b3d", 1.1, [[1.5, -26.5], [-0.5, -22], [1, -18]]);
  if (!back) {
    box(ctx, windup > 0.2 ? "#fff4a6" : "#ff9b42", -3.2, -23, 2.2, 1.4);
    box(ctx, windup > 0.2 ? "#fff4a6" : "#ff9b42", 1.4, -23, 2.2, 1.4);
  }
  // Sweeping curved soot-steel sickle blade
  const slash = reach * 8 - windup * 4;
  line(ctx, INK, 3.2, [[4, -14], [11 + slash * 0.6, -15], [17 + slash, -20]]);
  shape(ctx, bright ? FLASH : "#c8bfb8",
    [[8 + slash * 0.5, -14], [16 + slash, -22], [19 + slash, -16], [14 + slash * 0.8, -11], [10 + slash * 0.5, -12]], INK, 0.85);
  line(ctx, "#ff9946", 0.9, [[12 + slash * 0.7, -16], [17 + slash, -19]]);
}

// 31. Ember Herald — tall robed cinder-trumpeter with bronze brazier-horn and smoldering mantle
function drawEmberHerald(ctx, { stride, windup, reach, bright, back, time }) {
  const puff = Math.sin(time * 10) * 1.1 + windup * 2.8 + reach * 3;
  // Tall flared cinder robes
  shape(ctx, bright ? FLASH : ramp(ctx, -10, -35, 10, -2, ["#6e3b3c", "#3e2226", "#201318"]),
    [[-10 - stride, -2], [-9, -20], [-6, -34], [6, -34], [9, -20], [10 + stride, -2], [4, -4], [-4, -4]], INK, 1.15);
  // Smoldering ember mantle collar & shoulder drape
  shape(ctx, bright ? FLASH : "#562e2f",
    [[-12, -21], [-10, -30], [0, -32], [10, -30], [12, -21], [6, -19], [0, -23], [-6, -19]], INK, 1);
  line(ctx, "#eb7636", 1.5, [[-11, -21.5], [-6, -19.5], [0, -23.5], [6, -19.5], [11, -21.5]]);
  // Narrow mitre-like ash hood
  shape(ctx, bright ? FLASH : "#4c3f42", [[-5, -32], [-4, -41], [0, -44], [4, -41], [5, -32]], INK, 1);
  line(ctx, "#d8a862", 1.1, [[0, -42], [0, -33]]);
  if (!back) {
    box(ctx, "#ffb252", -3, -36, 2, 1.4);
    box(ctx, "#ffb252", 1, -36, 2, 1.4);
  }
  // Long upturned bronze brazier-horn
  const tilt = windup * -3 + reach * 2;
  line(ctx, INK, 4.2, [[3, -29], [16, -30 + tilt]]);
  line(ctx, "#b88950", 2.2, [[3, -29], [16, -30 + tilt]]);
  // Flared brazier bell
  shape(ctx, bright ? FLASH : "#d8ac6c",
    [[14, -32 + tilt], [22, -37 + tilt], [23, -25 + tilt], [14, -28 + tilt]], INK, 0.95);
  // Blazing embers inside horn bell
  const emberR = Math.max(1.2, 2.5 + puff * 0.45);
  oval(ctx, "rgba(255, 138, 52, 0.45)", 23, -31 + tilt, emberR + 2, emberR + 2.5);
  oval(ctx, windup > 0.2 || reach > 0.2 ? "#fff4a8" : "#ff9b42", 22.5, -31 + tilt, emberR * 0.7, emberR * 0.95);
}

const ENEMY_DRAWERS = {
  shade: drawShade,
  runner: drawRunner,
  twinRunner: drawTwinRunner,
  spitter: drawSpitter,
  volleySpitter: drawVolleySpitter,
  sapSower: drawSapSower,
  hexer: drawHexer,
  mender: drawMender,
  ashCaster: drawAshCaster,
  warden: drawWarden,
  stonebreaker: drawStonebreaker,
  eliteStonebreaker: drawEliteStonebreaker,
  belfryLancer: drawBelfryLancer,
  gateWarden: drawGateWarden,
  rootbinder: drawRootbinder,
  keeper: drawKeeper,
  glassSentinel: drawGlassSentinel,
  ashenRegent: drawAshenRegent,
  briarLeaper: drawBriarLeaper,
  aegisKnight: drawAegisKnight,
  gloomStalker: drawGloomStalker,
  prismSniper: drawPrismSniper,
  briarGuard: drawBriarGuard,
  sporeBulb: drawSporeBulb,
  thornLasher: drawThornLasher,
  lanternWisp: drawLanternWisp,
  cinderHound: drawCinderHound,
  mirrorShard: drawMirrorShard,
  choirAcolyte: drawChoirAcolyte,
  belfryShade: drawBelfryShade,
  emberHerald: drawEmberHerald
};

const HOVER_TYPES = new Set([
  "hexer",
  "mender",
  "ashCaster",
  "prismSniper",
  "lanternWisp",
  "mirrorShard",
  "choirAcolyte",
  "belfryShade",
  "emberHerald"
]);
const SHADOW_WIDTHS = {
  ashenRegent: 22,
  keeper: 20,
  glassSentinel: 20,
  rootbinder: 19,
  gateWarden: 19,
  eliteStonebreaker: 17,
  warden: 16,
  stonebreaker: 16,
  aegisKnight: 16,
  belfryLancer: 15,
  briarLeaper: 14,
  cinderHound: 14,
  briarGuard: 13,
  sporeBulb: 13,
  emberHerald: 13,
  thornLasher: 12,
  gloomStalker: 12,
  prismSniper: 11,
  choirAcolyte: 11,
  belfryShade: 11,
  lanternWisp: 10,
  mirrorShard: 10
};
const CUE_HEIGHTS = {
  ashenRegent: 55,
  glassSentinel: 54,
  rootbinder: 53,
  keeper: 52,
  gateWarden: 46,
  emberHerald: 46,
  aegisKnight: 43,
  choirAcolyte: 40
};

export const enemySpriteTypes = Object.keys(ENEMY_DRAWERS);

export function drawEnemy(ctx, x, y, { angle = Math.PI / 2, moving = false, walk = 0, time = 0,
    flash = 0, windup = 0, strike = 0, dead = 0, variant = 0, type = "shade",
    bossPhase = 0, charging = false, exposed = false, slowed = false,
    resonant = false, warded = false } = {}) {
  if (dead >= 1) return;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const reach = Math.sin(Math.PI * clamp(strike));
  const stride = moving ? Math.sin(walk * 0.47) : 0;
  const bob = moving ? -Math.abs(stride) * 2 : Math.sin(time * 8 + variant) * 0.55;
  const bright = flash > 0.18;
  const back = dy < -0.58;
  const side = Math.abs(dx) > 0.72;
  const turn = dx < -0.3 ? -1 : 1;
  const push = reach * 6 - windup * 3;
  const crumple = Math.round(dead * 8);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha *= 1 - dead;
  const shadowWidth = SHADOW_WIDTHS[type] ?? 13;
  shadow(ctx, shadowWidth);

  if (slowed) {
    oval(ctx, "rgba(130, 224, 255, 0.28)", 0, 0.5, shadowWidth + 2, 5.2, 0, "#9be8ff");
    shape(ctx, "#d8f8ff", [[-shadowWidth * 0.7, 1], [-shadowWidth * 0.55, -5], [-shadowWidth * 0.35, 1]]);
    shape(ctx, "#d8f8ff", [[shadowWidth * 0.35, 1], [shadowWidth * 0.58, -6], [shadowWidth * 0.75, 1]]);
  }

  ctx.scale(turn, 1);
  const drawForm = ENEMY_DRAWERS[type] ?? drawShade;
  const hover = type !== "shade" && HOVER_TYPES.has(type) ? 4 + Math.sin(time * 4 + variant) * 2.2 : 0;
  if (type === "shade") {
    drawShade(ctx, { dx, dy, turn, push, bob, windup, reach, stride, bright, back, side, dead, variant });
  } else {
    ctx.save();
    ctx.translate(dx * push * turn, bob + dy * push + crumple - hover);
    drawForm(ctx, { type, stride, windup, reach, bright, back, side, time, bossPhase });
    if (charging || exposed || bossPhase > 0) {
      const cueY = -(CUE_HEIGHTS[type] ?? 40);
      line(ctx, exposed ? "#f8e9a8" : charging ? "#ffb469" : "#eab9a5", 2,
        [[-9, cueY], [0, cueY - 4 - bossPhase], [9, cueY]]);
    }
    ctx.restore();
  }

  if (resonant || warded) {
    ctx.save();
    ctx.translate(dx * push * turn, bob + dy * push + crumple - hover);
    if (resonant) {
      const rx = Math.max(8, shadowWidth + 3);
      const ry = 6.2;
      const centerY = -17;
      ctx.strokeStyle = "rgba(110, 224, 255, 0.52)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, centerY, rx, ry, -0.08, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const orbit = time * 3.1 + variant + (i * TAU) / 3;
        const ox = Math.cos(orbit) * rx;
        const oy = centerY + Math.sin(orbit) * ry;
        shape(ctx, "#8ef0ff", [[ox, oy - 3.6], [ox + 2.6, oy], [ox, oy + 3.6], [ox - 2.6, oy]], "#e8fdff", 0.75);
      }
    }
    if (warded) {
      const wx = shadowWidth + 3.5;
      const pulse = 0.78 + Math.sin(time * 8 + variant) * 0.14;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.beginPath();
      ctx.moveTo(wx - 2.5, -31);
      ctx.quadraticCurveTo(wx + 6.5, -17, wx - 2.5, -3);
      ctx.quadraticCurveTo(wx + 1.5, -17, wx - 2.5, -31);
      ctx.closePath();
      ctx.fillStyle = "rgba(130, 214, 245, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "#b8f0ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wx - 2, -30);
      ctx.quadraticCurveTo(wx + 5.8, -17, wx - 2, -4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}
