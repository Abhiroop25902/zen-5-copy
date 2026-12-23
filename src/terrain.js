const { draw } = (() => {
  "use strict";

  const WIDTH = 480;
  const HEIGHT = 270;
  const FLOOR_SCALE = 2;
  const COURT = [
    [141, 62], [178, 58], [218, 55], [260, 54], [300, 57], [331, 62],
    [363, 69], [389, 76], [400, 87], [410, 98], [413, 112], [420, 126],
    [420, 147], [425, 155], [418, 178], [411, 193], [405, 207], [382, 218],
    [357, 228], [335, 233], [308, 233], [280, 238], [251, 240], [219, 240],
    [191, 237], [164, 235], [141, 230], [120, 225], [98, 216], [81, 205],
    [70, 195], [68, 185], [61, 173], [58, 156], [60, 144], [55, 130],
    [62, 119], [65, 104], [75, 94], [85, 82], [102, 74], [126, 66]
  ].map(([x, y]) => [240 + (x - 240) * 1.1, 147 + (y - 147) * 1.14]);
  const BRAZIERS = [[183, 61], [294, 58]];

  let floor;

  function path(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
  }

  function polygon(ctx, color, points) {
    path(ctx, points);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function line(ctx, color, points, width = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function rect(ctx, color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function seededRandom() {
    let state = 829403;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function pine(ctx, x, y, size, shaded = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const dark = shaded ? "#131f22" : "#182825";
    const base = shaded ? "#1c3030" : "#243b31";
    const high = shaded ? "#254039" : "#304c38";
    const light = shaded ? "#2c4640" : "#46593e";
    polygon(ctx, "#151f22", [[-21, 0], [-2, -3], [21, 0], [25, 4], [1, 7], [-22, 5]]);
    polygon(ctx, "#212824", [[-4, 3], [-3, -29], [4, -33], [3, 0], [8, 3], [5, 5], [-8, 5]]);
    rect(ctx, "#3a3b2b", -3, -13, 2, 13);
    polygon(ctx, dark, [
      [-2, -64], [2, -61], [5, -48], [9, -42], [7, -38], [14, -30],
      [12, -27], [20, -18], [17, -16], [23, -9], [20, -6], [11, -8],
      [8, -5], [2, -8], [-7, -5], [-10, -8], [-18, -6], [-24, -10],
      [-19, -14], [-17, -21], [-13, -23], [-13, -31], [-7, -40], [-8, -44]
    ]);
    polygon(ctx, base, [
      [-2, -62], [1, -59], [4, -47], [8, -41], [4, -39], [13, -30],
      [8, -30], [16, -22], [10, -21], [19, -13], [12, -14], [7, -11],
      [2, -14], [-3, -10], [-7, -13], [-16, -11], [-19, -14], [-12, -19],
      [-15, -21], [-9, -26], [-10, -32], [-4, -40], [-6, -43]
    ]);
    polygon(ctx, high, [
      [-2, -60], [0, -55], [-1, -43], [-5, -35], [-1, -36], [-3, -28],
      [-9, -21], [-18, -17], [-12, -24], [-11, -31], [-6, -40], [-7, -44]
    ]);
    rect(ctx, light, -5, -43, 2, 4);
    rect(ctx, light, -9, -29, 2, 2);
    rect(ctx, high, 2, -23, 5, 2);
    rect(ctx, dark, 2, -29, 3, 2);
    ctx.restore();
  }

  function boulder(ctx, x, y, size, moss = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.ellipse(2, 1, 16, 4, 0, 0, 2 * Math.PI);
    ctx.fillStyle = "#192923";
    ctx.fill();

    const stone = ctx.createLinearGradient(-8, -15, 7, 2);
    stone.addColorStop(0, "#63705d");
    stone.addColorStop(0.52, "#46554b");
    stone.addColorStop(1, "#2b3b37");
    ctx.beginPath();
    ctx.moveTo(-13, -1);
    ctx.quadraticCurveTo(-14, -12, -7, -14);
    ctx.quadraticCurveTo(-2, -17, 4, -16);
    ctx.quadraticCurveTo(12, -14, 14, -3);
    ctx.quadraticCurveTo(11, 1, 6, 1);
    ctx.quadraticCurveTo(-7, 4, -13, -1);
    ctx.fillStyle = stone;
    ctx.fill();
    line(ctx, "rgba(117, 127, 102, 0.35)", [[-10, -8], [-5, -12], [2, -13], [6, -11]], 0.9);
    line(ctx, "rgba(29, 45, 39, 0.52)", [[-6, 1], [-4, -6], [1, -8], [3, -5]], 1.15);
    if (moss) {
      polygon(ctx, "#52664a", [[-11, -9], [-7, -15], [-1, -16], [3, -15], [1, -13], [-3, -12], [-4, -10], [-9, -11]]);
      rect(ctx, "#72805a", -6, -15, 4, 1);
      rect(ctx, "#3b533b", -11, -7, 3, 3);
    }
    ctx.restore();
  }

  function grass(ctx, x, y, s = 1, warm = false, mirrored = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mirrored ? -s : s, s);
    polygon(ctx, "#24382a", [[-7, 1], [-3, -1], [5, -1], [9, 1], [4, 2], [-5, 2]]);
    polygon(ctx, warm ? "#5d6343" : "#406045", [[-1, 1], [-2, -3], [-7, -7], [-3, -7], [0, -4], [1, -1]]);
    polygon(ctx, warm ? "#747951" : "#507354", [[0, 1], [0, -5], [2, -9], [4, -10], [3, -6], [2, 0]]);
    polygon(ctx, warm ? "#686747" : "#38573d", [[1, 1], [4, -4], [8, -6], [7, -3], [4, 1]]);
    rect(ctx, warm ? "#84805c" : "#638365", 2, -9, 1, 2);
    ctx.restore();
  }

  function fern(ctx, x, y, size, warm = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const stem = warm ? "#74754d" : "#405e42";
    const leaf = warm ? "#5f6742" : "#375a42";
    const high = warm ? "#87905c" : "#527155";
    line(ctx, stem, [[-8, -5], [-3, -1], [1, 2], [4, -3], [8, -8]]);
    line(ctx, stem, [[1, 2], [0, -5], [-2, -11], [-5, -13]]);
    for (const [lx, ly, reach, tip] of [
      [-1, -2, -5, -1], [-2, -5, -6, -3], [-3, -8, -6, -7], [-2, -7, 1, -11],
      [2, 0, 7, -1], [4, -3, 9, -3], [6, -6, 10, -7], [5, -4, 5, -9],
      [-4, -2, -8, -1], [-6, -4, -10, -4], [-5, -4, -6, -9]
    ]) {
      polygon(ctx, leaf, [[lx, ly], [reach, tip], [reach, tip - 2], [lx + 1, ly - 1]]);
      rect(ctx, high, reach, tip - 2, 1, 1);
    }
    ctx.restore();
  }

  function forest(ctx) {
    rect(ctx, "#22332c", 0, 0, WIDTH, HEIGHT);
    polygon(ctx, "#2c4135", [
      [30, 84], [96, 61], [213, 54], [352, 51], [431, 78], [454, 139],
      [459, 213], [387, 265], [299, 270], [130, 271], [47, 240], [29, 162]
    ]);
    polygon(ctx, "#343e31", [
      [39, 165], [64, 128], [117, 110], [162, 80], [264, 65], [360, 84], [429, 128],
      [448, 171], [414, 214], [396, 244], [333, 255], [296, 247], [266, 270], [185, 270],
      [140, 249], [93, 244], [54, 217]
    ]);
    polygon(ctx, "#1e2e2a", [
      [0, 0], [480, 0], [480, 64], [453, 75], [429, 70], [405, 78], [380, 60],
      [345, 63], [322, 54], [295, 55], [273, 49], [238, 52], [204, 48], [160, 58],
      [139, 56], [119, 71], [86, 71], [60, 87], [28, 83], [0, 101]
    ]);
    polygon(ctx, "#19282a", [[0, 0], [480, 0], [480, 32], [410, 42], [330, 33], [267, 21], [137, 30], [88, 50], [0, 62]]);
    polygon(ctx, "#182824", [[0, 236], [26, 229], [45, 246], [76, 258], [117, 270], [0, 270]]);
    polygon(ctx, "#1d2e28", [[374, 270], [409, 257], [430, 238], [455, 236], [480, 205], [480, 270]]);
    const farPines = [
      [6, 63, 1.24], [26, 58, 0.9], [48, 60, 1.1], [71, 49, 0.75], [87, 61, 1.16],
      [111, 49, 0.92], [132, 38, 0.87], [153, 42, 1.13], [174, 40, 0.65], [194, 37, 1.13],
      [218, 31, 0.77], [244, 34, 1.03], [261, 38, 0.91], [282, 38, 1.16], [305, 39, 0.88],
      [326, 38, 1.07], [345, 43, 1.13], [363, 54, 1.03], [380, 51, 0.88], [397, 68, 1.10],
      [421, 63, 1.24], [439, 63, 1.0], [459, 65, 1.12], [481, 73, 1.29]
    ];
    farPines.forEach(([x, y, s], index) => { if (index % 2 === 0) pine(ctx, x, y, s, true); });
    ctx.save();
    ctx.translate(195, 48);
    ctx.scale(1, 0.37);
    const mist = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
    mist.addColorStop(0, "rgba(163, 188, 160, 0.20)");
    mist.addColorStop(0.5, "rgba(140, 176, 154, 0.10)");
    mist.addColorStop(1, "rgba(126, 172, 156, 0)");
    rect(ctx, mist, -190, -130, 380, 320);
    ctx.restore();
    for (const [x, y, s] of [[111, 72, 0.9], [129, 62, 0.9], [142, 58, 0.62], [334, 56, 0.73], [356, 64, 1.15], [379, 74, 0.98]]) {
      boulder(ctx, x, y, s);
    }
  }

  function court(ctx) {
    const random = seededRandom();
    polygon(ctx, "#24342c", COURT.map(([x, y]) => [240 + (x - 240) * 1.04, 147 + (y - 147) * 1.11 + 4]));
    polygon(ctx, "#51553e", COURT.map(([x, y]) => [240 + (x - 240) * 1.02, 147 + (y - 147) * 1.04 + 2]));
    polygon(ctx, "#464a3d", COURT);
    polygon(ctx, "#4d5142", [[203, 55], [208, 43], [219, 37], [259, 37], [273, 44], [281, 59]]);
    polygon(ctx, "#3c4937", [[196, 236], [279, 235], [279, 246], [268, 250], [271, 270], [208, 270], [204, 258]]);
    polygon(ctx, "#4a5142", [[207, 235], [278, 235], [268, 247], [215, 253], [211, 263], [204, 261]]);
    ctx.save();
    path(ctx, COURT);
    ctx.clip();
    rect(ctx, "#393e35", 30, 38, 420, 220);
    const colors = ["#4b5043", "#515648", "#4e5446", "#55594a", "#52584a", "#4d5347", "#4a5145", "#575c4e"];
    for (let y = 38; y < 260; y += 14) {
      let x = 22 - Math.floor(random() * 30);
      while (x < 455) {
        const w = 25 + Math.floor(random() * 22);
        const top = y + Math.floor(random() * 3);
        const depth = 10 + Math.floor(random() * 4);
        const border = x < 105 || x > 366 || y < 78 || y > 220;
        const palette = colors[Math.floor(random() * colors.length)];
        const face = ctx.createLinearGradient(x + 4, top, x + w * 0.34, top + depth);
        face.addColorStop(0, border && random() < 0.27 ? "#434f3e" : palette);
        face.addColorStop(0.63, palette);
        face.addColorStop(1, "#444c40");
        polygon(ctx, face, [
          [x + 3, top], [x + w - 2, top], [x + w + 2, top + 3],
          [x + w + 4, top + depth - 2], [x + w, top + depth],
          [x + 5, top + depth], [x, top + depth - 2], [x, top + 3]
        ]);
        rect(ctx, border ? "#5b624f" : "#626758", x + 4, top + 0.25, 4 + Math.floor(random() * w * 0.57), 0.75);
        rect(ctx, "#44483e", x + 7, top + depth - 1, w - 9, 0.65);
        if (random() < 0.3) {
          line(ctx, "#41473b", [[x + 18, top + depth], [x + 16, top + depth - 3], [x + 13, top + depth - 5], [x + 11, top + depth - 5]]);
        }
        if (random() < (border ? 0.7 : 0.25)) {
          rect(ctx, "#484d41", x + 5, top + 4, 3 + Math.floor(random() * 7), 1);
          rect(ctx, "#5c614e", x + w - 9, top + depth - 4, 3, 1);
        }
        x += w + 4;
      }
    }
    for (const [x, y, stretch] of [[62, 130, 24], [81, 101, 32], [110, 82, 19], [135, 72, 25], [334, 64, 25],
      [371, 77, 30], [401, 101, 25], [413, 155, 29], [378, 209, 32], [339, 222, 28], [120, 213, 25], [85, 198, 30]]) {
      polygon(ctx, "#4b5a42", [[x, y], [x + stretch - 7, y - 2], [x + stretch, y + 1], [x + stretch - 5, y + 4],
        [x + 20, y + 2], [x + 14, y + 6], [x + 4, y + 4], [x - 3, y + 5]]);
      rect(ctx, "#5c674b", x + 5, y, 6, 1);
    }
    const wash = ctx.createRadialGradient(219, 124, 22, 234, 138, 205);
    wash.addColorStop(0, "rgba(190, 164, 105, 0.17)");
    wash.addColorStop(0.64, "rgba(130, 138, 104, 0.045)");
    wash.addColorStop(1, "rgba(16, 34, 29, 0.24)");
    rect(ctx, wash, 30, 38, 420, 220);
    ctx.restore();

    // Broken courses at the two entrances.
    for (const [x, y, w] of [[213, 44, 54], [209, 48, 61], [208, 52, 66], [211, 241, 55], [215, 246, 46], [211, 253, 49], [215, 263, 51]]) {
      rect(ctx, "#535746", x, y, w, 4);
      rect(ctx, "#646656", x + 1, y, w * 0.67, 1);
      rect(ctx, "#3b4639", x + Math.round(w * 0.62), y + 1, 1, 3);
    }
  }

  function ring(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    const marks = [
      [[-51, -7], [-46, -13], [-35, -19], [-16, -23], [4, -24], [18, -22]],
      [[28, -20], [42, -15], [50, -7], [53, 0], [51, 7], [41, 15]],
      [[34, 18], [15, 23], [-7, 24], [-24, 21], [-35, 18]],
      [[-44, 14], [-50, 9], [-53, 1], [-52, -4]]
    ];
    for (const points of marks) {
      line(ctx, "#484c3f", points.map(([px, py]) => [px, py + 1]), 2.5);
      line(ctx, "#6d6750", points, 1.25);
    }
    const star = [[-27, 0], [-8, -4], [0, -12], [7, -4], [27, 0], [8, 4], [0, 12], [-7, 4], [-27, 0]];
    line(ctx, "#6a654e", star, 1.3);
    polygon(ctx, "#68614a", [[0, -4], [6, 0], [0, 4], [-6, 0]]);
    for (const [dx, dy] of [[-60, 0], [59, 0], [0, -28], [0, 28]]) {
      polygon(ctx, "#6d6c54", [[dx - 4, dy], [dx, dy - 2], [dx + 4, dy], [dx, dy + 2]]);
    }
    ctx.restore();
  }

  function wall(ctx, x, y, length, flipped) {
    ctx.save();
    ctx.translate(x, y);
    if (flipped) ctx.scale(-1, 1);
    polygon(ctx, "#2d3a33", [[-4, 5], [length + 3, 5], [length + 7, -1], [length + 4, -15], [-4, -16]]);
    polygon(ctx, "#46564a", [[0, 0], [length, 0], [length + 3, -12], [length - 2, -16], [0, -17], [-5, -13]]);
    for (let n = 0; n < length - 3; n += 12) {
      rect(ctx, "#556258", n, -13 - (n % 5), 11, 6);
      rect(ctx, "#657161", n + 1, -13 - (n % 5), 8, 1);
      rect(ctx, "#3b4a40", n + 2, -6, 11, 4);
      rect(ctx, "#2d3b35", n, -2, 8, 1);
    }
    polygon(ctx, "#53674d", [[-5, -13], [-1, -17], [9, -17], [9, -15], [19, -15], [15, -13], [5, -14], [3, -12]]);
    rect(ctx, "#607552", -1, -17, 9, 1);
    ctx.restore();
  }

  function gate(ctx) {
    wall(ctx, 158, 58, 56, false);
    wall(ctx, 317, 56, 55, true);
    polygon(ctx, "#2c3831", [[195, 57], [209, 46], [262, 44], [284, 54], [276, 61], [206, 64]]);
    for (const [x, y, lit] of [[201, 52, true], [265, 50, false]]) {
      polygon(ctx, "#3c4b41", [[x - 3, y + 1], [x + 3, y - 3], [x + 15, y - 4], [x + 19, y - 1], [x + 15, y + 3], [x, y + 4]]);
      rect(ctx, "#3b4740", x, y - 29, 15, 29);
      rect(ctx, lit ? "#697264" : "#586459", x, y - 28, 11, 28);
      rect(ctx, lit ? "#7c8270" : "#697565", x, y - 28, 3, 27);
      for (const dy of [8, 16, 24]) line(ctx, "#49564b", [[x, y - dy], [x + 11, y - dy], [x + 14, y - dy - 1]]);
      rect(ctx, "#536155", x - 2, y - 5, 15, 4);
      rect(ctx, "#78816d", x - 2, y - 5, 11, 1);
      rect(ctx, "#636f60", x - 2, y - 28, 15, 3);
    }
    const arch = [[203, 26], [205, 19], [212, 12], [222, 8], [237, 7], [251, 9], [262, 15], [271, 22], [277, 29],
      [264, 30], [260, 24], [252, 18], [244, 15], [233, 14], [221, 17], [214, 22], [211, 27]];
    polygon(ctx, "#778073", arch);
    polygon(ctx, "#46564e", [[211, 27], [214, 22], [221, 17], [233, 14], [244, 15], [252, 18], [260, 24], [264, 30],
      [262, 34], [257, 27], [250, 21], [241, 18], [231, 18], [221, 21], [215, 30]]);
    line(ctx, "#90917b", [[204, 23], [208, 17], [216, 11], [227, 8], [237, 7]]);
    line(ctx, "#525d53", [[209, 16], [216, 20]]);
    line(ctx, "#536258", [[219, 9], [223, 16]]);
    line(ctx, "#536258", [[249, 9], [246, 16]]);
    line(ctx, "#536258", [[261, 14], [256, 21]]);
    line(ctx, "#536258", [[272, 22], [265, 26]]);
    polygon(ctx, "#9b895e", [[231, 7], [236, 4], [242, 5], [242, 11], [237, 16], [232, 12]]);
    polygon(ctx, "#c2ab73", [[234, 8], [237, 6], [240, 8], [237, 12]]);
    rect(ctx, "#565d4a", 236, 8, 2, 2);
    polygon(ctx, "#455945", [[258, 13], [266, 15], [272, 20], [272, 27], [268, 29], [266, 25], [268, 20], [262, 18]]);
    rect(ctx, "#56694b", 269, 24, 2, 7);
    rect(ctx, "#637753", 266, 33, 2, 4);
  }

  function brazierBase(ctx, x, y) {
    polygon(ctx, "#27362e", [[x - 7, y + 1], [x + 5, y - 2], [x + 14, y + 1], [x + 10, y + 4], [x - 4, y + 5]]);
    polygon(ctx, "#706956", [[x - 4, y + 1], [x - 4, y - 5], [x - 1, y - 8], [x + 4, y - 8], [x + 5, y - 2], [x + 7, y], [x + 4, y + 3], [x - 4, y + 3]]);
    rect(ctx, "#9c8963", x - 3, y - 5, 2, 6);
    rect(ctx, "#554f44", x + 3, y - 4, 2, 5);
    polygon(ctx, "#836c4c", [[x - 9, y - 11], [x - 6, y - 6], [x + 5, y - 6], [x + 9, y - 11]]);
    rect(ctx, "#b0996a", x - 8, y - 11, 16, 1);
    rect(ctx, "#554737", x - 6, y - 11, 12, 1);
  }

  function lightBrazier(ctx, x, y, time) {
    const flame = Math.sin(time * 9 + x) * 1.7 + Math.sin(time * 17 + x);
    const glow = ctx.createRadialGradient(x, y - 11, 1, x, y - 8, 29);
    glow.addColorStop(0, "rgba(249, 165, 75, 0.32)");
    glow.addColorStop(0.45, "rgba(234, 138, 62, 0.105)");
    glow.addColorStop(1, "rgba(216, 118, 46, 0)");
    rect(ctx, glow, x - 29, y - 37, 58, 58);
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 11);
    ctx.quadraticCurveTo(x - 7, y - 14, x - 4, y - 17);
    ctx.quadraticCurveTo(x - 3, y - 12, x + flame, y - 23);
    ctx.quadraticCurveTo(x + 3, y - 19, x + 2, y - 15);
    ctx.quadraticCurveTo(x + 5, y - 15, x + 5, y - 18);
    ctx.quadraticCurveTo(x + 8, y - 12, x + 3, y - 10);
    ctx.closePath();
    ctx.fillStyle = "#d07839";
    ctx.fill();
    polygon(ctx, "#f2b35a", [[x - 3, y - 11], [x - 3, y - 14], [x + flame, y - 18], [x + 2, y - 14], [x + 3, y - 11]]);
    rect(ctx, "#ffe2a0", x - 1, y - 13, 2, 2);
    const rise = (time * 17 + x) % 22;
    if (rise < 16) rect(ctx, rise < 6 ? "#e29b56" : "#a67349", x + 5 - Math.floor(rise / 5), y - 20 - Math.floor(rise), 1, 1);
  }

  function borderPlants(ctx) {
    for (const [x, y, s] of [
      [11, 100, 1.35], [40, 109, 1.04], [13, 146, 1.49], [23, 199, 1.1], [-4, 243, 1.66],
      [19, 263, 1.15], [477, 98, 1.62], [446, 111, 1.23], [471, 166, 1.55],
      [456, 220, 1.29], [477, 257, 1.6], [443, 270, 0.87]
    ]) pine(ctx, x, y, s, x < 14 || x > 469);
    for (const [x, y, s] of [
      [65, 90, 0.85], [49, 120, 0.51], [39, 154, 0.9], [45, 189, 0.8],
      [63, 218, 0.75], [89, 235, 1.05], [104, 261, 1.21], [131, 254, 0.58],
      [159, 249, 0.68], [181, 262, 0.84], [304, 256, 0.8], [336, 250, 0.87],
      [385, 246, 1.14], [418, 231, 0.91], [436, 192, 0.49], [443, 162, 0.85], [430, 124, 0.74], [408, 81, 0.91]
    ].filter(([x, y], index) => index % 2 === 0 && (Math.abs((x - 240) / 195) ** 3 + Math.abs((y - 147) / 101) ** 3 > 1))) boulder(ctx, x, y, s);
    const tufts = [
      [40, 118], [50, 139], [48, 150], [29, 159], [45, 170], [32, 189], [47, 200], [71, 217], [77, 221],
      [102, 232], [114, 239], [133, 244], [147, 243], [153, 251], [162, 258], [181, 250], [190, 263],
      [286, 244], [300, 248], [306, 261], [316, 242], [340, 255], [354, 246], [365, 241], [377, 238],
      [401, 227], [410, 230], [422, 210], [433, 207], [432, 187], [441, 177], [429, 153], [432, 142],
      [433, 128], [420, 113], [410, 90], [383, 69], [345, 63], [330, 60], [152, 63], [126, 74], [108, 80], [80, 89]
    ];
    tufts.forEach(([x, y], index) => {
      if (index % 3 === 0 && Math.abs((x - 240) / 195) ** 3 + Math.abs((y - 147) / 101) ** 3 > 1)
        grass(ctx, x, y, 0.65 + (index % 4) * 0.12, index % 3 === 0, index % 2 === 0);
    });
    for (const [x, y, size, warm] of [
      [40, 145, 1, false], [51, 208, 1.3, true], [68, 232, 1.2, false], [115, 250, 1.3, true], [139, 268, 1.5, false],
      [166, 252, 0.95, true], [194, 268, 1.2, false], [298, 258, 1.2, true], [361, 255, 1.4, false],
      [403, 246, 1.3, true], [423, 225, 1, true], [447, 192, 1.35, false], [445, 144, 1.2, true],
      [421, 99, 0.98, false], [391, 76, 0.9, false], [114, 82, 0.92, false]
    ].filter(([x, y], index) => index % 2 === 0 && (Math.abs((x - 240) / 195) ** 3 + Math.abs((y - 147) / 101) ** 3 > 1))) fern(ctx, x, y, size, warm);

    // Dry leaves collect near the entrance and weathered borders.
    for (const [x, y] of [[71, 114], [74, 117], [90, 103], [102, 91], [165, 81], [191, 75], [200, 76], [248, 60],
      [266, 66], [272, 75], [301, 70], [358, 81], [376, 91], [385, 96], [399, 111], [410, 143],
      [404, 188], [394, 198], [390, 199], [367, 215], [351, 218], [332, 221], [312, 232], [286, 230],
      [191, 231], [187, 230], [159, 226], [155, 228], [89, 199], [92, 195], [70, 174], [69, 168]]) {
      rect(ctx, "#7a6748", x, y, 2, 1);
      rect(ctx, "#5c523e", x + 1, y + 1, 2, 1);
    }
  }

  function mossCourt(ctx) {
    forest(ctx);
    court(ctx);
    ring(ctx, 240, 150);
    gate(ctx);
    borderPlants(ctx);
    for (const [x, y] of BRAZIERS) brazierBase(ctx, x, y);
  }

  function mossLights(ctx, time) {
    for (const [x, y] of BRAZIERS) lightBrazier(ctx, x, y, time);
    for (const [x, y, phase] of [[44, 123, 0.8], [95, 223, 1.7], [417, 210, 2.5], [436, 130, 3.3], [108, 68, 4.1]]) {
      const pulse = Math.sin(time * 1.7 + phase);
      if (pulse > 0.45) {
        rect(ctx, pulse > 0.83 ? "#b7b36a" : "#6f804f",
          x + Math.round(Math.sin(time * 0.87 + phase) * 5), y + Math.round(pulse * 4), 1, 1);
      }
    }
  }

  function stoneFloor(ctx, { rim, mortar, tiles, edge, width, height }) {
    path(ctx, COURT);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    rect(ctx, mortar, 0, 0, WIDTH, HEIGHT);
    const random = seededRandom();
    for (let y = 38, row = 0; y < 260; y += height, row++) {
      for (let x = 20 - (row % 2) * width / 2; x < 455; x += width) {
        const color = tiles[Math.floor(random() * tiles.length)];
        const right = x + width - 2;
        const bottom = y + height - 2;
        polygon(ctx, color, [[x + 2, y], [right - 2, y], [right, y + 2], [right, bottom],
          [x + 1, bottom], [x, bottom - 2], [x, y + 2]]);
        rect(ctx, edge, x + 4, y + 1, 7 + random() * (width - 17), 0.75);
      }
    }
    const shade = ctx.createRadialGradient(229, 130, 16, 240, 146, 206);
    shade.addColorStop(0, "#cbc8c30d");
    shade.addColorStop(1, "#0c171c29");
    rect(ctx, shade, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
    path(ctx, COURT);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function cloisterArch(ctx, x, base) {
    ctx.beginPath();
    ctx.moveTo(x - 28, base);
    ctx.lineTo(x - 28, base - 20);
    ctx.quadraticCurveTo(x - 28, base - 42, x, base - 50);
    ctx.quadraticCurveTo(x + 28, base - 42, x + 28, base - 20);
    ctx.lineTo(x + 28, base);
    ctx.strokeStyle = "#233b47";
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = "#4d6671";
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const pier of [x - 28, x + 28]) {
      rect(ctx, "#536b74", pier - 4, base - 19, 8, 18);
      rect(ctx, "#344c58", pier - 2, base - 16, 5, 15);
      rect(ctx, "#3d5865", pier - 7, base - 2, 14, 5);
      rect(ctx, "#45637370", pier - 3, base + 3, 6, 22);
    }
  }

  function floodedCloister(ctx) {
    const water = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    water.addColorStop(0, "#182a34");
    water.addColorStop(0.46, "#2c5260");
    water.addColorStop(1, "#192f3a");
    rect(ctx, water, 0, 0, WIDTH, HEIGHT);

    for (const [x, base] of [[29, 71], [99, 63], [169, 59], [240, 58], [311, 59], [381, 63], [451, 71]]) {
      cloisterArch(ctx, x, base);
    }
    const random = seededRandom();
    for (let i = 0; i < 150; i++) {
      const x = random() * WIDTH;
      const y = 64 + random() * 205;
      const length = 4 + random() * 18;
      rect(ctx, i % 6 === 0 ? "#9cc6c025" : "#4c788360", x, y, length, 0.75);
    }
    polygon(ctx, "#344852", [[217, 55], [221, 47], [262, 47], [271, 55]]);
    polygon(ctx, "#344852", [[207, 234], [277, 234], [285, 263], [198, 263]]);
    for (const y of [241, 249, 257]) rect(ctx, "#526c76", 210, y, 65, 1);

    stoneFloor(ctx, { rim: "#263c48", mortar: "#37474f", edge: "#61727a", width: 38, height: 13,
      tiles: ["#46565e", "#47565d", "#4c5b62", "#4a585e", "#495960"] });
    line(ctx, "#566b72", [[205, 147], [240, 131], [275, 147], [240, 163], [205, 147]]);
    line(ctx, "#596e72", [[219, 147], [240, 138], [261, 147], [240, 156], [219, 147]]);
  }

  function furnaceWindow(ctx, x, y) {
    const glow = ctx.createRadialGradient(x, y + 1, 2, x, y + 1, 46);
    glow.addColorStop(0, "#b0653b80");
    glow.addColorStop(1, "#b0653b00");
    rect(ctx, glow, x - 46, y - 46, 92, 92);
    rect(ctx, "#15171d", x - 23, y - 16, 46, 32);
    rect(ctx, "#62534d", x - 20, y - 15, 40, 28);
    const coals = ctx.createLinearGradient(x, y - 11, x, y + 11);
    coals.addColorStop(0, "#4c2b28");
    coals.addColorStop(0.7, "#9e4c34");
    coals.addColorStop(1, "#d2854e");
    rect(ctx, coals, x - 17, y - 12, 34, 23);
    for (let column = x - 13; column < x + 16; column += 7) {
      rect(ctx, "#30282a", column, y - 12, 2, 23);
    }
    rect(ctx, "#2d2830", x - 21, y + 11, 42, 5);
    rect(ctx, "#756154", x - 21, y + 11, 42, 1);
  }

  function lanternFoundry(ctx) {
    const stone = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    stone.addColorStop(0, "#22232a");
    stone.addColorStop(0.54, "#332b2d");
    stone.addColorStop(1, "#25242a");
    rect(ctx, stone, 0, 0, WIDTH, HEIGHT);

    for (const x of [36, 137, 240, 343, 444]) furnaceWindow(ctx, x, 31);
    for (const x of [4, 86, 188, 291, 394, 476]) {
      polygon(ctx, "#2d2d34", [[x - 7, 0], [x + 7, 0], [x + 11, 50], [x + 8, 65], [x - 11, 65], [x - 10, 51]]);
      line(ctx, "#514e52", [[x - 5, 0], [x - 7, 50], [x - 8, 62]], 2);
      rect(ctx, "#656062", x - 3, 44, 3, 2);
      rect(ctx, "#171a20", x - 13, 61, 25, 4);
    }
    for (const [x, y] of [[26, 113], [445, 112], [25, 216], [452, 215]]) furnaceWindow(ctx, x, y);
    for (const x of [10, 468]) {
      line(ctx, "#58403c", [[x, 61], [x, 198], [x + (x < 240 ? 21 : -21), 246]], 7);
      line(ctx, "#844a3b", [[x, 61], [x, 198], [x + (x < 240 ? 21 : -21), 246]], 1.5);
    }
    polygon(ctx, "#3c3438", [[212, 56], [213, 45], [266, 45], [273, 56]]);
    polygon(ctx, "#3c3438", [[204, 232], [279, 232], [287, 265], [196, 265]]);
    for (const y of [242, 248, 254, 260]) rect(ctx, "#5f5351", 208, y, 65, 1);

    stoneFloor(ctx, { rim: "#29282e", mortar: "#3a3a40", edge: "#67656a", width: 66, height: 24,
      tiles: ["#48484d", "#4c4b4e", "#4d4e52", "#49494d", "#4b4a50"] });
    for (const y of [131, 162]) {
      line(ctx, "#53545a", [[198, y], [282, y]]);
      for (const x of [201, 240, 279]) rect(ctx, "#626064", x - 1, y - 1, 2, 2);
    }
  }

  function foundryEmbers(ctx, time) {
    for (const [x, y, offset] of [[22, 116, 6], [35, 119, 25], [444, 115, 15], [456, 218, 42], [20, 220, 37]]) {
      const rise = (time * 11 + offset) % 46;
      if (rise < 25) rect(ctx, rise < 13 ? "#ce8554" : "#8c5647", x + Math.sin(rise * 0.16) * 3, y - rise, 1, 1);
    }
  }

  function glassConservatory(ctx) {
    const backdrop = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    backdrop.addColorStop(0, "#262938");
    backdrop.addColorStop(0.48, "#30363d");
    backdrop.addColorStop(1, "#252333");
    rect(ctx, backdrop, 0, 0, WIDTH, HEIGHT);

    for (const [x, sill] of [[68, 71], [154, 56], [240, 47], [326, 56], [412, 71]]) {
      polygon(ctx, "#1a212b", [[x - 31, sill], [x - 31, sill - 31], [x, sill - 57],
        [x + 31, sill - 31], [x + 31, sill]]);
      polygon(ctx, "#4e7774", [[x - 26, sill - 5], [x - 26, sill - 29], [x, sill - 51],
        [x + 26, sill - 29], [x + 26, sill - 5]]);
      polygon(ctx, "#72988c", [[x - 26, sill - 5], [x, sill - 51], [x, sill - 5]]);
      line(ctx, "#293948", [[x - 26, sill - 29], [x + 26, sill - 29]], 2.5);
      line(ctx, "#293948", [[x, sill - 52], [x, sill - 5]], 2.5);
      line(ctx, "#adb9a1", [[x - 22, sill - 28], [x - 4, sill - 43]], 1.2);
      rect(ctx, "#444756", x - 33, sill - 5, 66, 5);
    }

    for (const [x, y, size] of [[23, 89, 1.3], [36, 155, 1.45], [66, 229, 1.55],
      [131, 255, 1.15], [352, 255, 1.25], [413, 228, 1.45], [441, 154, 1.4], [460, 93, 1.25]]) {
      rect(ctx, "#3d414d", x - 9, y + 3, 18, 7);
      fern(ctx, x, y, size);
    }

    stoneFloor(ctx, { rim: "#292737", mortar: "#383746", edge: "#696579", width: 53, height: 19,
      tiles: ["#454254", "#494657", "#4b4759", "#454556", "#4b4757"] });
    line(ctx, "#777384", [[214, 147], [240, 133], [266, 147], [240, 161], [214, 147]]);
    line(ctx, "#767b86", [[229, 147], [240, 141], [251, 147], [240, 153], [229, 147]]);
  }

  function ashenBelfry(ctx) {
    const backdrop = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    backdrop.addColorStop(0, "#1c1920");
    backdrop.addColorStop(0.5, "#282228");
    backdrop.addColorStop(1, "#1a171e");
    rect(ctx, backdrop, 0, 0, WIDTH, HEIGHT);

    // Tall pointed belfry louver arches along the northern stone wall
    for (const [x, sill] of [[64, 72], [152, 57], [240, 49], [328, 57], [416, 72]]) {
      polygon(ctx, "#141118", [[x - 28, sill], [x - 28, sill - 30], [x, sill - 55],
        [x + 28, sill - 30], [x + 28, sill]]);
      const dusk = ctx.createLinearGradient(x, sill - 50, x, sill - 4);
      dusk.addColorStop(0, "#3b2c32");
      dusk.addColorStop(0.6, "#66403c");
      dusk.addColorStop(1, "#8f553f");
      polygon(ctx, dusk, [[x - 22, sill - 5], [x - 22, sill - 28], [x, sill - 48],
        [x + 22, sill - 28], [x + 22, sill - 5]]);
      // Slanted wooden bell louvers
      for (let ly = sill - 34; ly <= sill - 10; ly += 6) {
        line(ctx, "#231c22", [[x - 21, ly], [x + 21, ly]], 2.2);
        line(ctx, "#524247", [[x - 20, ly - 1], [x + 20, ly - 1]], 0.7);
      }
      rect(ctx, "#3d353c", x - 31, sill - 5, 62, 5);
      rect(ctx, "#5c5052", x - 31, sill - 5, 62, 1);
    }

    // Flanking cracked bronze bell rims and iron chains outside the arena
    for (const [bx, by, dir] of [[24, 152, 1], [456, 152, -1]]) {
      line(ctx, "#463d42", [[bx, 20], [bx, by - 22]], 2.5);
      polygon(ctx, "#4e3e36", [[bx - 16, by + 16], [bx - 12, by - 12], [bx, by - 22],
        [bx + 12, by - 12], [bx + 16, by + 16]]);
      polygon(ctx, "#6d5848", [[bx - 13, by + 14], [bx - 9, by - 10], [bx, by - 18],
        [bx + dir * 4, by - 10], [bx + dir * 6, by + 14]]);
      line(ctx, "#2a201f", [[bx + dir * 2, by - 10], [bx - dir * 3, by + 2], [bx + dir * 1, by + 14]], 1.4);
      rect(ctx, "#8c7258", bx - 16, by + 13, 32, 3);
    }

    // Stone entrance steps
    polygon(ctx, "#362f35", [[210, 56], [213, 45], [267, 45], [272, 56]]);
    polygon(ctx, "#362f35", [[204, 233], [279, 233], [287, 265], [196, 265]]);
    for (const y of [242, 249, 256, 262]) rect(ctx, "#5b4f52", 208, y, 65, 1);

    // High-contrast charred slate flagstones for the playable court
    stoneFloor(ctx, { rim: "#27222a", mortar: "#332e37", edge: "#635a60", width: 48, height: 18,
      tiles: ["#413d45", "#454049", "#48434c", "#433f47", "#4a454d"] });

    // Subtle central cracked bronze bell-seal medallion
    ctx.save();
    ctx.translate(240, 148);
    ctx.strokeStyle = "#6e5d52";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 26, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "#5c4e48";
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 17, 0, 0, 2 * Math.PI);
    ctx.stroke();
    line(ctx, "#786454", [[-14, 10], [-10, -6], [0, -13], [10, -6], [14, 10], [-14, 10]], 1.3);
    line(ctx, "#524340", [[-30, -8], [-8, -2], [6, 5], [28, 10]], 1.1);
    ctx.restore();

    // Four perimeter iron censers
    for (const [cx, cy] of [[106, 67], [374, 67], [78, 224], [402, 224]]) {
      brazierBase(ctx, cx, cy);
    }
  }

  function belfryAsh(ctx, time) {
    for (const [cx, cy] of [[106, 67], [374, 67]]) lightBrazier(ctx, cx, cy, time);
    // Slowly drifting pale ash motes and distant warm embers
    for (const [x, y, phase, warm] of [
      [48, 108, 0.4, false], [116, 86, 1.3, true], [204, 62, 2.2, false],
      [318, 66, 3.1, false], [386, 88, 3.9, true], [434, 128, 4.7, false],
      [84, 214, 5.4, true], [398, 216, 6.2, true]
    ]) {
      const drift = (time * 10 + phase * 9) % 36;
      const alpha = Math.sin((drift / 36) * Math.PI);
      if (alpha > 0.25) {
        rect(ctx, warm ? (alpha > 0.7 ? "#e89254" : "#9c593e") : "#b5ada8",
          x + Math.sin(time * 1.4 + phase) * 6, y - drift * 0.65, warm ? 1.5 : 1, 1);
      }
    }
  }

  const themes = {
    "moss-court": { build: mossCourt, animate: mossLights },
    "flooded-cloister": { build: floodedCloister },
    "lantern-foundry": { build: lanternFoundry, animate: foundryEmbers },
    "glass-conservatory": { build: glassConservatory },
    "ashen-belfry": { build: ashenBelfry, animate: belfryAsh }
  };

  function buildFloor(build) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH * FLOOR_SCALE;
    canvas.height = HEIGHT * FLOOR_SCALE;
    const ctx = canvas.getContext("2d");
    ctx.scale(FLOOR_SCALE, FLOOR_SCALE);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    build(ctx);
    return canvas;
  }

  function draw(ctx, time, theme = "moss-court") {
    const scenery = Object.hasOwn(themes, theme) ? themes[theme] : themes["moss-court"];
    if (floor?.scenery !== scenery) floor = { scenery, canvas: buildFloor(scenery.build) };
    ctx.drawImage(floor.canvas, 0, 0, WIDTH, HEIGHT);
    scenery.animate?.(ctx, time);
  }

  return { draw };
})();

export { draw };
