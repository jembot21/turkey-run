import { FINISH_X, FARM_END, BARN_END, KITCHEN_END, getFlamePhase, getStage } from './world.js';
import { GROUND_Y } from './turkey.js';
import { feedbackShake } from './feedback.js';

export const COLORS = {
  ink: '#48271b',
  brown: '#66391f',
  darkBrown: '#382118',
  orange: '#d46e32',
  orangeLight: '#f19446',
  gold: '#e8ad3e',
  cream: '#fff2d4',
  paper: '#f7dfaa',
  grass: '#718046',
  grassLight: '#92a052',
  sky: '#f4c677',
  blue: '#6686a0',
  red: '#b84b38',
};

function line(ctx, points, color = COLORS.ink, width = 4) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = COLORS.ink, width = 4, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function rounded(ctx, x, y, w, h, radius, fill, stroke = COLORS.ink, width = 4) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s = 1, opacity = 1, tint = '#fff0d2') {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.beginPath();
  ctx.moveTo(x - 54 * s, y + 9 * s);
  ctx.bezierCurveTo(x - 70 * s, y - 3 * s, x - 49 * s, y - 25 * s, x - 28 * s, y - 14 * s);
  ctx.bezierCurveTo(x - 19 * s, y - 39 * s, x + 17 * s, y - 35 * s, x + 23 * s, y - 14 * s);
  ctx.bezierCurveTo(x + 49 * s, y - 23 * s, x + 62 * s, y + 1 * s, x + 47 * s, y + 12 * s);
  ctx.closePath();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.restore();
}

function drawHill(ctx, x, base, width, height, fill) {
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + width * 0.43, base - height * 1.2, x + width, base);
  ctx.lineTo(x + width, GROUND_Y + 30);
  ctx.lineTo(x, GROUND_Y + 30);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function sceneHash(value, salt = 0) {
  let n = (Math.floor(value) | 0) ^ Math.imul(salt + 1, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function polygon(ctx, points, fill, stroke = COLORS.ink, width = 4) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawSmoke(ctx, x, y, scale = 1, time = 0) {
  ctx.save();
  ctx.globalAlpha *= 0.56;
  ctx.strokeStyle = '#f8ead1';
  ctx.lineWidth = 5 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - 8 * scale, y - 13 * scale, x + (Math.sin(time * 1.3) * 7 - 8) * scale, y - 20 * scale,
    x + (Math.cos(time * 0.9) * 9 + 7) * scale, y - 31 * scale);
  ctx.bezierCurveTo(x + 22 * scale, y - 42 * scale, x - 2 * scale, y - 51 * scale,
    x + 9 * scale, y - 61 * scale);
  ctx.stroke();
  ctx.restore();
}

function drawFarmhouse(ctx, x, ground, scale = 1, time = 0) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, 0, -132, 216, 132, 4, '#e6bd72', COLORS.ink, 5);
  for (let y = -119; y < -15; y += 16) line(ctx, [[5, y], [211, y]], '#c99855', 2);
  // Deep eaves and a roof with a visible run of shingles.
  polygon(ctx, [[-20, -126], [35, -191], [177, -191], [236, -126]], '#8e4634', COLORS.ink, 5);
  line(ctx, [[-10, -131], [216, -131]], '#5b382c', 5);
  for (let row = 0; row < 4; row += 1) {
    const y = -178 + row * 12;
    const inset = 18 + row * 8;
    line(ctx, [[35 + inset, y], [177 - inset, y]], '#bd7650', 2);
    for (let col = 0; col < 7; col += 1) {
      const px = 43 + col * 22 + ((row % 2) * 10);
      if (px < 177 - inset) line(ctx, [[px, y - 2], [px + 9, y + 4]], '#d09362', 1.6);
    }
  }
  // Chimney and a gentle curling wisp.
  rounded(ctx, 160, -224, 27, 58, 3, '#a85b43', COLORS.ink, 3);
  line(ctx, [[158, -218], [190, -218]], '#e2b579', 3);
  drawSmoke(ctx, 174, -227, 0.82, time);
  // Warm framed windows with cross rails.
  for (const wx of [17, 154]) {
    rounded(ctx, wx - 4, -99, 51, 49, 5, '#f4d394', '#fff0d2', 5);
    rounded(ctx, wx, -95, 43, 41, 3, '#ffc56a', COLORS.ink, 3);
    line(ctx, [[wx + 21, -94], [wx + 21, -55]], '#fff0d2', 3);
    line(ctx, [[wx + 2, -75], [wx + 41, -75]], '#fff0d2', 3);
    line(ctx, [[wx - 5, -48], [wx + 48, -48]], '#8e6746', 3);
  }
  // Recessed plank door and its small brass knob.
  rounded(ctx, 82, -87, 53, 87, 4, '#825033', COLORS.ink, 4);
  rounded(ctx, 90, -79, 37, 71, 3, '#a66b3d', '#e6bd72', 2);
  line(ctx, [[92, -46], [125, -46]], '#d1995b', 2);
  ellipse(ctx, 120, -43, 2.5, 2.5, '#f1c15f', COLORS.ink, 1);
  // A deep porch roof, two posts and a low rail make this read as a home.
  polygon(ctx, [[47, -91], [75, -111], [145, -111], [177, -91]], '#a95a3d', COLORS.ink, 4);
  line(ctx, [[50, -86], [174, -86]], '#f4d9a2', 4);
  for (const px of [58, 86, 142, 168]) rounded(ctx, px, -85, 7, 82, 2, '#f0d29a', COLORS.ink, 2);
  rounded(ctx, 48, -7, 130, 9, 2, '#9b643c', COLORS.ink, 3);
  line(ctx, [[54, -30], [173, -30]], '#e8c889', 3);
  line(ctx, [[45, 0], [181, 0]], '#61402e', 5);
  ctx.restore();
}

function drawRedBarn(ctx, x, ground, scale = 1) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, 0, -151, 266, 151, 3, '#b74335', COLORS.ink, 5);
  for (let px = 15; px < 258; px += 22) line(ctx, [[px, -145], [px, -5]], '#d66c4b', 2);
  // Distinctive gambrel roof: shoulders break the slope before the ridge.
  polygon(ctx, [[-19, -145], [14, -185], [79, -222], [187, -222], [252, -185], [285, -145],
    [260, -145], [230, -171], [182, -198], [84, -198], [36, -171], [6, -145]], '#694332', COLORS.ink, 5);
  line(ctx, [[15, -183], [81, -216], [185, -216], [251, -183]], '#ba8058', 3);
  line(ctx, [[38, -171], [84, -194], [182, -194], [228, -171]], '#9a6749', 2);
  // White corner boards and a framed loft window.
  for (const px of [7, 247]) rounded(ctx, px, -147, 11, 145, 2, '#f2e4c8', COLORS.ink, 2);
  rounded(ctx, 113, -180, 42, 33, 6, '#f7ca73', '#fff0d2', 5);
  rounded(ctx, 118, -175, 32, 24, 4, '#694332', COLORS.ink, 2);
  line(ctx, [[134, -174], [134, -152]], '#fff0d2', 2);
  line(ctx, [[119, -163], [149, -163]], '#fff0d2', 2);
  // Broad white-trimmed double doors with separate X braces.
  rounded(ctx, 62, -119, 142, 120, 3, '#f3e5c6', COLORS.ink, 3);
  rounded(ctx, 69, -113, 64, 111, 2, '#cf6542', '#8a382d', 3);
  rounded(ctx, 133, -113, 64, 111, 2, '#cf6542', '#8a382d', 3);
  line(ctx, [[133, -112], [133, -3]], '#fff0d2', 3);
  line(ctx, [[77, -103], [124, -54], [124, -11]], '#f8e8c6', 5);
  line(ctx, [[124, -103], [77, -54], [77, -11]], '#f8e8c6', 5);
  line(ctx, [[143, -103], [190, -54], [190, -11]], '#f8e8c6', 5);
  line(ctx, [[190, -103], [143, -54], [143, -11]], '#f8e8c6', 5);
  line(ctx, [[130, -3], [136, -3]], '#fff0d2', 4);
  // Little side windows and the bright sill along the barn.
  for (const wx of [24, 222]) {
    rounded(ctx, wx, -96, 24, 27, 3, '#f5d28a', '#fff0d2', 3);
    line(ctx, [[wx + 12, -95], [wx + 12, -70]], '#fff0d2', 2);
  }
  line(ctx, [[9, -4], [256, -4]], '#f2e4c8', 4);
  ctx.restore();
}

function drawSilo(ctx, x, ground, scale = 1) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.moveTo(4, -147); ctx.quadraticCurveTo(4, -160, 35, -163);
  ctx.quadraticCurveTo(66, -160, 66, -147); ctx.lineTo(66, -3); ctx.quadraticCurveTo(35, 3, 4, -3); ctx.closePath();
  ctx.fillStyle = '#d8c7a0'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(35, -147, 31, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e6d7b6'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.stroke();
  for (const px of [14, 35, 56]) line(ctx, [[px, -143], [px, -6]], '#b5a47f', 2);
  for (const y of [-116, -77, -38]) line(ctx, [[7, y], [63, y]], '#ad9a76', 2);
  rounded(ctx, 27, -31, 17, 29, 3, '#8d6748', COLORS.ink, 2);
  ctx.restore();
}

function drawKitchenHouse(ctx, x, ground, scale = 1, time = 0) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, 0, -151, 250, 151, 4, '#d8aa68', COLORS.ink, 5);
  for (let y = -137; y < -13; y += 17) line(ctx, [[5, y], [245, y]], '#bd8954', 2);
  polygon(ctx, [[-21, -145], [44, -211], [206, -211], [272, -145]], '#703f35', COLORS.ink, 5);
  line(ctx, [[-11, -148], [263, -148]], '#4e332b', 5);
  for (let row = 0; row < 4; row += 1) {
    const y = -197 + row * 12;
    line(ctx, [[49 + row * 6, y], [201 - row * 6, y]], '#a96b4a', 2);
  }
  rounded(ctx, 186, -239, 30, 65, 3, '#a65b42', COLORS.ink, 3);
  line(ctx, [[183, -232], [219, -232]], '#e7c58d', 3);
  drawSmoke(ctx, 202, -242, 0.9, time + 1.7);
  // Porch roof, broad steps and sturdy posts frame a welcoming kitchen.
  polygon(ctx, [[33, -102], [65, -126], [189, -126], [221, -102]], '#9d583d', COLORS.ink, 4);
  line(ctx, [[35, -98], [219, -98]], '#f3d6a0', 4);
  for (const px of [47, 80, 174, 207]) rounded(ctx, px, -97, 8, 95, 2, '#efd19b', COLORS.ink, 2);
  rounded(ctx, 38, -7, 187, 9, 2, '#99623d', COLORS.ink, 3);
  line(ctx, [[44, -34], [218, -34]], '#e8c888', 3);
  // Hanging iron pans, clearly part of the porch kitchen.
  for (const [px, py, r] of [[111, -94, 10], [143, -91, 8], [173, -94, 11]]) {
    line(ctx, [[px, -112], [px, py - r]], '#563d31', 2);
    ellipse(ctx, px, py, r, r * 0.72, '#51453d', '#292722', 2);
    line(ctx, [[px + r - 1, py], [px + r + 8, py - 2]], '#51453d', 3);
  }
  // Warm windows and a glowing oven door visible through the front wall.
  for (const wx of [15, 205]) {
    rounded(ctx, wx, -124, 37, 43, 4, '#ffc66e', '#fff0d2', 5);
    line(ctx, [[wx + 18, -121], [wx + 18, -83]], '#fff0d2', 3);
    line(ctx, [[wx + 2, -103], [wx + 35, -103]], '#fff0d2', 3);
  }
  ctx.save(); ctx.shadowColor = '#ff9d43'; ctx.shadowBlur = 21;
  rounded(ctx, 99, -79, 57, 72, 5, '#6b3f30', COLORS.ink, 4);
  rounded(ctx, 107, -69, 41, 46, 4, '#f3a24a', '#ffd28b', 3);
  rounded(ctx, 114, -61, 27, 28, 3, '#ffd777', '#8c4a2f', 2);
  ctx.restore();
  line(ctx, [[106, -87], [149, -87]], '#f5e5c8', 3);
  for (const bx of [27, 218]) {
    ellipse(ctx, bx, -3, 16, 10, '#c96b32', COLORS.ink, 3);
    line(ctx, [[bx, -12], [bx + 2, -18], [bx + 8, -17]], '#667442', 3);
    line(ctx, [[bx - 8, -5], [bx, -10], [bx + 8, -5]], '#e28b43', 2);
  }
  ctx.restore();
}

function drawWaterTower(ctx, x, ground, scale = 1) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, -42, -211, 84, 56, 8, '#a76443', COLORS.ink, 4);
  ctx.beginPath(); ctx.ellipse(0, -211, 42, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#d49b62'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4; ctx.stroke();
  polygon(ctx, [[-42, -211], [-32, -234], [32, -234], [42, -211]], '#875238', COLORS.ink, 3);
  for (const px of [-26, -9, 9, 26]) line(ctx, [[px, -201], [px, -164]], '#d18d57', 2);
  line(ctx, [[-40, -181], [40, -181]], '#e2b778', 3);
  const legs = [[-34, -158, -53, 0], [34, -158, 53, 0]];
  for (const [topX, topY, footX, footY] of legs) line(ctx, [[topX, topY], [footX, footY]], '#815338', 8);
  line(ctx, [[-49, -105], [48, -50]], '#c78c54', 5);
  line(ctx, [[49, -105], [-48, -50]], '#c78c54', 5);
  line(ctx, [[-47, -51], [47, -51]], '#805137', 5);
  rounded(ctx, -59, -5, 118, 8, 3, '#93603b', COLORS.ink, 3);
  ctx.restore();
}

function drawWindmill(ctx, x, ground, scale = 1, time = 0) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  polygon(ctx, [[-33, 0], [-25, -140], [-19, -151], [19, -151], [25, -140], [33, 0]], '#d8a357', COLORS.ink, 4);
  rounded(ctx, -34, -5, 68, 8, 3, '#9b6038', COLORS.ink, 3);
  // Tower cross-bracing gives the narrow base a sturdy, windmill-like frame.
  line(ctx, [[-22, -106], [22, -65]], '#8c5334', 4);
  line(ctx, [[22, -106], [-22, -65]], '#8c5334', 4);
  line(ctx, [[-23, -58], [23, -18]], '#8c5334', 4);
  line(ctx, [[23, -58], [-23, -18]], '#8c5334', 4);
  line(ctx, [[-21, -106], [21, -106]], '#efcf98', 3);
  rounded(ctx, -10, -42, 20, 38, 3, '#875133', COLORS.ink, 2);
  ctx.beginPath(); ctx.arc(0, -143, 8, 0, Math.PI * 2); ctx.fillStyle = COLORS.cream; ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    ctx.save(); ctx.translate(0, -143); ctx.rotate(i * Math.PI / 2 + Math.PI / 4 + Math.sin(time * 0.35) * 0.025);
    rounded(ctx, -6, -83, 12, 83, 4, '#f4e3bd', COLORS.ink, 3);
    line(ctx, [[-4, -66], [4, -66]], '#b79562', 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawTree(ctx, x, ground, scale = 1, color = '#71814b') {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, -8, -104, 16, 106, 5, '#875132', COLORS.ink, 3);
  line(ctx, [[0, -45], [-24, -68]], '#875132', 7);
  line(ctx, [[0, -53], [25, -78]], '#875132', 7);
  for (const [cx, cy, rx, ry] of [[-25, -98, 31, 27], [7, -128, 38, 33], [36, -97, 31, 26]]) {
    ellipse(ctx, cx, cy, rx, ry, color, COLORS.ink, 3);
    ellipse(ctx, cx - 7, cy - 5, rx * 0.42, ry * 0.25, color.startsWith('#7') ? '#b5ac61' : '#edaf57', 'transparent', 0);
  }
  ctx.restore();
}

function drawPine(ctx, x, ground, scale = 1, color = '#5d7046') {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, -6, -87, 12, 90, 3, '#805034', COLORS.ink, 2);
  for (const [top, half] of [[-142, 34], [-112, 43], [-80, 51]]) {
    polygon(ctx, [[0, top - 27], [-half, top + 24], [half, top + 24]], color, COLORS.ink, 2.5);
    line(ctx, [[-half * 0.67, top + 12], [0, top - 21], [half * 0.67, top + 12]], '#9ca05b', 2);
  }
  ctx.restore();
}

function drawBird(ctx, x, y, scale = 1, color = '#6b4a38') {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, 3); ctx.quadraticCurveTo(-5, -4, 0, 2);
  ctx.quadraticCurveTo(6, -5, 13, 2); ctx.stroke();
  ctx.restore();
}

function drawBackgroundBush(ctx, x, ground, scale, color) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  for (const [cx, cy, rx, ry] of [[-17, -9, 20, 13], [2, -15, 22, 17], [22, -8, 19, 13]]) {
    ellipse(ctx, cx, cy, rx, ry, color, 'transparent', 0);
  }
  ctx.restore();
}

function drawScenicHayStack(ctx, x, ground, scale = 1) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  ellipse(ctx, 0, -12, 31, 14, '#c89a58', '#775737', 2);
  ellipse(ctx, 0, -25, 25, 12, '#d9ad66', '#775737', 2);
  line(ctx, [[-19, -33], [18, -32]], '#f0ce83', 2);
  for (const px of [-15, -2, 11, 21]) line(ctx, [[px, -29], [px + 3, -20]], '#a87b46', 1.5);
  ctx.restore();
}

function drawScenicSign(ctx, x, ground, text, scale = 1) {
  ctx.save(); ctx.translate(x, ground); ctx.scale(scale, scale);
  rounded(ctx, -3, -3, 6, 47, 2, '#825332', COLORS.ink, 2);
  rounded(ctx, -34, -47, 68, 29, 4, '#c18a4d', COLORS.ink, 3);
  line(ctx, [[-26, -40], [25, -40]], '#e7bd79', 1.5);
  ctx.fillStyle = '#fff0d2'; ctx.font = 'bold 10px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 0, -28);
  ctx.restore();
}

function drawBackgroundHills(ctx, camera, width, stage) {
  const palettes = [
    ['#d89559', '#8e9b59', '#718247'],
    ['#bd7953', '#7e8b4e', '#687b43'],
    ['#b66f50', '#7d8050', '#687548'],
  ][stage];
  const layers = [
    { factor: 0.18, step: 470, base: 428, height: 132, fill: palettes[0] },
    { factor: 0.39, step: 390, base: 484, height: 94, fill: palettes[1] },
    { factor: 0.64, step: 315, base: 548, height: 66, fill: palettes[2] },
  ];
  for (const layer of layers) {
    const offset = camera * layer.factor;
    const first = Math.floor(offset / layer.step) * layer.step - layer.step;
    for (let cell = first; cell < offset + width + layer.step; cell += layer.step) {
      const worldX = camera * (1 - layer.factor) + cell;
      const variation = 0.84 + sceneHash(cell, stage + layer.step) * 0.38;
      drawHill(ctx, worldX, layer.base, layer.step * 1.16, layer.height * variation, layer.fill);
    }
  }
}

function drawBackgroundTreeLine(ctx, camera, width, stage) {
  const colors = [
    ['#687b45', '#556d42'],
    ['#657747', '#4e6843'],
    ['#687a4b', '#526c46'],
  ][stage];
  const factor = 0.72;
  const step = 132;
  const offset = camera * factor;
  const first = Math.floor(offset / step) * step - step;
  for (let cell = first; cell < offset + width + step; cell += step) {
    const worldX = camera * (1 - factor) + cell + sceneHash(cell, 4) * 42;
    const scale = 0.48 + sceneHash(cell, 5) * 0.38;
    if (sceneHash(cell, 6) < 0.38) drawPine(ctx, worldX, GROUND_Y + 17, scale, colors[1]);
    else drawTree(ctx, worldX, GROUND_Y + 17, scale, colors[0]);
    if (sceneHash(cell, 7) > 0.57) {
      drawBackgroundBush(ctx, worldX + 49, GROUND_Y + 13, 0.55 + sceneHash(cell, 8) * 0.35, '#79864b');
    }
  }
}

function drawCloudLayers(ctx, camera, width, stage) {
  const farFactor = 0.16;
  const farStep = 345;
  const farOffset = camera * farFactor;
  const farFirst = Math.floor(farOffset / farStep) * farStep - farStep;
  for (let cell = farFirst; cell < farOffset + width + farStep; cell += farStep) {
    const x = camera * (1 - farFactor) + cell + sceneHash(cell, 10) * 72;
    const y = 93 + sceneHash(cell, 11) * 105;
    drawCloud(ctx, x, y, 0.47 + sceneHash(cell, 12) * 0.33, 0.54, '#fff0d8');
  }
  const nearFactor = 0.34;
  const nearStep = 510;
  const nearOffset = camera * nearFactor;
  const nearFirst = Math.floor(nearOffset / nearStep) * nearStep - nearStep;
  for (let cell = nearFirst; cell < nearOffset + width + nearStep; cell += nearStep) {
    const x = camera * (1 - nearFactor) + cell + sceneHash(cell, 13) * 130;
    const y = 166 + sceneHash(cell, 14) * 84;
    const tint = stage === 2 ? '#ffe2bd' : '#fff4dc';
    drawCloud(ctx, x, y, 0.66 + sceneHash(cell, 15) * 0.3, 0.82, tint);
  }
  const birdFactor = 0.24;
  const birdStep = 570;
  const birdOffset = camera * birdFactor;
  const birdFirst = Math.floor(birdOffset / birdStep) * birdStep - birdStep;
  for (let cell = birdFirst; cell < birdOffset + width + birdStep; cell += birdStep) {
    if (sceneHash(cell, 16) < 0.28) continue;
    const x = camera * (1 - birdFactor) + cell + 150 + sceneHash(cell, 17) * 160;
    const y = 205 + sceneHash(cell, 18) * 82;
    drawBird(ctx, x, y, 0.8 + sceneHash(cell, 19) * 0.5);
    drawBird(ctx, x + 25, y - 8, 0.6 + sceneHash(cell, 20) * 0.4);
  }
}

function drawScenery(ctx, state, width) {
  const camera = state.cameraX;
  const stage = state.turkey.x < FARM_END ? 0 : state.turkey.x < BARN_END ? 1 : 2;
  drawBackgroundHills(ctx, camera, width, stage);
  drawCloudLayers(ctx, camera, width, stage);
  drawBackgroundTreeLine(ctx, camera, width, stage);
  drawHarvestLayers(ctx, state, width);

  // Scenery anchors come from the fixed course layout; every composition is repeatable.
  for (let i = 0; i < state.course.scenery.length; i += 1) {
    const prop = state.course.scenery[i];
    if (prop.x < camera - 420 || prop.x > camera + width + 420) continue;
    if (prop.kind === 'farm') {
      if (prop.x < 400) {
        drawWindmill(ctx, prop.x, 552, 0.86, state.time);
      } else if (prop.x === 1200 || prop.x === 2050) {
        drawSilo(ctx, prop.x - 72, 548, 0.83);
        drawRedBarn(ctx, prop.x, 548, prop.x === 1200 ? 0.9 : 0.84);
        drawScenicSign(ctx, prop.x + 257, 586, 'HAY', 0.72);
      } else {
        drawFarmhouse(ctx, prop.x, 548, prop.x === 1660 ? 0.86 : 0.98, state.time);
        drawScenicSign(ctx, prop.x + 222, 582, 'FARM', 0.72);
      }
    } else if (prop.kind === 'barn') {
      if (prop.x === 2300) {
        drawWindmill(ctx, prop.x + 4, 552, 0.96, state.time);
        drawRedBarn(ctx, prop.x + 100, 550, 1.02);
        drawScenicHayStack(ctx, prop.x + 345, 554, 0.58);
      } else if (prop.x === 2700) {
        drawWaterTower(ctx, prop.x + 62, 557, 0.9);
        drawRedBarn(ctx, prop.x + 105, 550, 1.13);
      } else {
        const size = prop.x === 3180 ? 1.27 : prop.x === 3590 ? 1.12 : 1.25;
        drawSilo(ctx, prop.x - 69, 550, 0.9);
        drawRedBarn(ctx, prop.x, 550, size);
        drawScenicHayStack(ctx, prop.x + 300, 560, 0.54);
      }
    } else {
      const size = prop.x === 6170 ? 1.56 : prop.x === 5310 ? 1.16 : 0.95;
      drawKitchenHouse(ctx, prop.x, 551, size, state.time);
      if (prop.x !== 6170) drawScenicSign(ctx, prop.x + 252 * size, 587, 'KITCHEN', 0.68);
    }
  }
  if (stage === 1) drawBarnInterior(ctx, state, width);
}

// Scenic only: these rows never enter the course or collision collections.
function drawHarvestLayers(ctx, state, width) {
  const camera = state.cameraX;
  const autumn = ['#b34932', '#d56730', '#dca13b', '#963e30', '#bc7b35'];
  for (let cell = Math.floor(camera * 0.8 / 560) * 560 - 560; cell < camera * 0.8 + width + 560; cell += 560) {
    const x = camera * 0.2 + cell;
    drawTree(ctx, x, 555, 2.9, autumn[Math.floor(sceneHash(cell, 119) * 5)]);
  }
  for (let cell = Math.floor(camera * 0.48 / 100) * 100 - 100; cell < camera * 0.48 + width + 100; cell += 100) {
    const x = camera * 0.52 + cell;
    drawTree(ctx, x, 487, 1.05 + sceneHash(cell, 120) * 0.65, autumn[Math.floor(sceneHash(cell, 121) * autumn.length)]);
    line(ctx, [[x - 48, 492], [x + 53, 492]], '#b58048', 6);
    line(ctx, [[x - 48, 511], [x + 53, 511]], '#d9ad65', 5);
    rounded(ctx, x - 3, 471, 8, 65, 2, '#96603b', COLORS.ink, 2);
  }
  // A continuous harvest row, set back from the playable lane.
  for (let cell = Math.floor(camera / 180) * 180 - 180; cell < camera + width + 180; cell += 180) {
    const x = cell + 35;
    ctx.save(); ctx.translate(x, 572); ctx.scale(0.85, 0.85);
    drawScenicHayStack(ctx, 0, 0, 1.8);
    drawGroundPumpkins(ctx, 57, 0);
    if (sceneHash(cell, 122) > 0.5) drawCrate(ctx, { x: -66, width: 39, height: 37, top: -37 });
    else {
      rounded(ctx, -66, -51, 31, 49, 7, '#a16a3d', COLORS.ink, 3);
      for (const y of [-40, -13]) line(ctx, [[-65, y], [-36, y]], '#63503d', 4);
    }
    for (let j = 0; j < 3; j += 1) {
      const cx = 88 + j * 13;
      line(ctx, [[cx, 0], [cx - 4, -70 - j * 8]], '#907e37', 3);
      for (let k = 0; k < 3; k += 1) {
        const y = -15 - k * 17;
        polygon(ctx, [[cx, y], [cx - 24, y - 15], [cx - 8, y + 2], [cx + 23, y - 19]], '#b2a047', '#7d7138', 1);
      }
      ellipse(ctx, cx - 5, -64 - j * 8, 4, 12, '#e2b14a', '#8e7134', 1);
    }
    ctx.restore();
  }
  if (state.turkey.x > KITCHEN_END) {
    for (let x = Math.floor(camera / 140) * 140 - 140; x < camera + width + 140; x += 140) {
      drawTree(ctx, x, 574, 2.15, autumn[Math.floor(sceneHash(x, 123) * 5)]);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const x = camera + width * (0.2 + i * 0.36);
    polygon(ctx, [[x + 90, 135], [x + 128, 135], [x - 80, 580], [x - 200, 580]], 'rgba(255, 219, 144, 0.09)', null);
  }
  for (let i = 0; i < 25; i += 1) {
    const x = camera + sceneHash(i, 155) * width + Math.sin(state.time * 0.35 + i) * 7;
    const y = 220 + (sceneHash(i, 156) * 280 + state.time * 3) % 280;
    ellipse(ctx, x, y, 1.2, 1.2, 'rgba(255, 230, 167, 0.6)', 'transparent', 0);
  }
}

function drawBarnInterior(ctx, state, width) {
  const camera = state.cameraX;
  const left = Math.max(FARM_END, camera - 60);
  const right = Math.min(BARN_END, camera + width + 60);
  if (right <= left) return;
  ctx.save(); ctx.beginPath(); ctx.rect(left, 0, right - left, GROUND_Y); ctx.clip();
  const wall = ctx.createLinearGradient(0, 150, 0, 610);
  wall.addColorStop(0, '#633c2b'); wall.addColorStop(1, '#bd7a42');
  ctx.fillStyle = wall; ctx.fillRect(left, 0, right - left, GROUND_Y);
  for (let x = Math.floor(left / 52) * 52; x < right + 52; x += 52) {
    line(ctx, [[x, 0], [x, 574]], '#855333', 3);
    line(ctx, [[x + 6, 190], [x + 6, 563]], '#c0874a', 1);
  }
  for (let x = Math.floor(left / 380) * 380; x < right + 380; x += 380) {
    // Loft, stall rails, massive framing and a sunlit upper window.
    rounded(ctx, x + 35, 354, 280, 200, 3, '#704931', COLORS.ink, 4);
    for (let sx = x + 47; sx < x + 312; sx += 27) rounded(ctx, sx, 389, 12, 161, 2, '#af7a43', COLORS.ink, 2);
    line(ctx, [[x + 35, 401], [x + 315, 401]], '#e0b16a', 8);
    drawScenicHayStack(ctx, x + 120, 556, 2.1);
    drawScenicHayStack(ctx, x + 219, 554, 1.65);
    rounded(ctx, x + 100, 176, 100, 115, 5, '#ffcf78', '#482c21', 10);
    line(ctx, [[x + 150, 176], [x + 150, 291]], '#805338', 8);
    line(ctx, [[x + 100, 232], [x + 200, 232]], '#805338', 7);
    drawBird(ctx, x + 180, 206, 0.38, '#9d6339');
    polygon(ctx, [[x + 103, 241], [x + 197, 241], [x + 50, 601], [x - 155, 601]], 'rgba(255, 212, 125, 0.12)', null);
    rounded(ctx, x, 0, 22, 586, 2, '#593625', '#35251c', 4);
    line(ctx, [[x + 12, 143], [x + 179, 47], [x + 379, 143]], '#b17a44', 16);
    line(ctx, [[x + 12, 143], [x + 90, 221]], '#593625', 14);
    line(ctx, [[x + 280, 117], [x + 280, 223]], '#3e2c22', 4);
    ctx.save(); ctx.shadowColor = '#ffbd59'; ctx.shadowBlur = 30;
    rounded(ctx, x + 263, 223, 34, 47, 5, '#ffd077', '#402c20', 5);
    line(ctx, [[x + 280, 228], [x + 280, 265]], '#b27438', 3);
    ctx.restore();
  }
  for (let i = 0; i < 38; i += 1) {
    const x = camera + sceneHash(i, 130) * width + Math.sin(state.time * 0.4 + i) * 9;
    const y = 183 + (sceneHash(i, 131) * 355 + state.time * (3 + i % 4)) % 355;
    ellipse(ctx, x, y, 1.5, 1.5, 'rgba(255, 225, 162, 0.55)', 'transparent', 0);
  }
  rounded(ctx, left - 4, 123, right - left + 8, 26, 2, '#805131', '#3d291e', 5);
  ctx.restore();
}

function drawChicken(ctx, x, y, scale = 1, peck = false) {
  drawPoult(ctx, { x, y }, 0, scale, { peck });
}

export function drawPoult(ctx, poult, time = 0, scale = 1, { nest = false, panic = false, peck = false } = {}) {
  const x = poult.x;
  const ground = poult.y;
  if (nest) {
    ellipse(ctx, x, ground + 1, 24, 7, '#ae8042', '#704b2c', 2);
    ellipse(ctx, x, ground - 1, 18, 4, '#d6ad62', 'transparent', 0);
    for (let i = 0; i < 5; i += 1) {
      const px = x - 15 + i * 7;
      line(ctx, [[px, ground + 1], [px + 6, ground - 6 - (i % 2) * 2]], '#f0cf83', 2);
    }
  }
  const hop = Math.sin(time * (panic ? 17 : 12) + (poult.id || 0) * 0.9) * (panic ? 5 : 2.2);
  ctx.save(); ctx.translate(x, ground - hop); ctx.scale(scale, scale);
  if (panic) {
    ctx.globalAlpha = 0.86;
    line(ctx, [[-14, -12], [-23, -15]], '#fff1ca', 2);
    line(ctx, [[-15, -7], [-27, -7]], '#fff1ca', 2);
  }
  // At scale 2 the outlined silhouette is 54 px tall, including the feet.
  ellipse(ctx, 0, -11, 10.5, 8, '#f4c343', COLORS.ink, 2.2, -0.08);
  ellipse(ctx, -8, -19, 2.6, 4.2, '#ffdc68', 'transparent', 0, -0.3);
  ctx.save();
  if (peck) { ctx.translate(6, -11); ctx.rotate(0.8); ctx.translate(-6, 11); }
  ellipse(ctx, 6, -18, 6.2, 6.2, '#ffda59', COLORS.ink, 2);
  ellipse(ctx, 8, -19, 1.25, 1.35, COLORS.ink, COLORS.ink, 1);
  polygon(ctx, [[11, -18], [17, -16], [11, -14]], '#ef8629', COLORS.ink, 1.1);
  ctx.restore();
  line(ctx, [[-4, -4], [-5, 0], [-9, 1]], COLORS.ink, 1.8);
  line(ctx, [[4, -4], [5, 0], [9, 1]], COLORS.ink, 1.8);
  ctx.restore();
}

function isNearGameplayProp(x, state) {
  const collections = [
    state.course.fences,
    state.course.platforms,
    state.course.covers,
    state.course.corn,
    state.course.flames,
    state.course.mud,
  ];
  for (const collection of collections) {
    for (const item of collection) {
      const left = item.x - 48;
      const right = item.x + (item.width || 0) + 48;
      if (x >= left && x <= right) return true;
    }
  }
  return false;
}

function drawFlowerPatch(ctx, x, ground, variant) {
  const colors = ['#e6a34c', '#e5d07b', '#c97852', '#f0d59a'];
  const flower = colors[variant % colors.length];
  for (let i = 0; i < 3; i += 1) {
    const px = x + i * 7 - 7;
    const height = 7 + ((variant + i) % 3) * 2;
    line(ctx, [[px, ground + 3], [px - 1, ground - height]], '#657343', 1.5);
    ellipse(ctx, px - 1, ground - height, 2.2, 2, flower, 'transparent', 0);
  }
}

function drawGroundPumpkins(ctx, x, ground) {
  for (const offset of [-5, 7]) {
    ellipse(ctx, x + offset, ground + 1, 6, 4, '#c96b32', '#8d4e31', 1.3);
    line(ctx, [[x + offset, ground - 3], [x + offset + 1, ground - 6]], '#607344', 2);
  }
}

function drawGroundHay(ctx, x, ground) {
  ellipse(ctx, x, ground + 2, 13, 4, '#bd9151', 'transparent', 0);
  line(ctx, [[x - 10, ground + 1], [x + 10, ground + 1]], '#d4b06b', 1.5);
  line(ctx, [[x - 5, ground - 1], [x - 2, ground + 3]], '#987243', 1);
  line(ctx, [[x + 3, ground - 1], [x + 6, ground + 3]], '#987243', 1);
}

function drawGrassTuft(ctx, x, ground, variant) {
  const greens = ['#65733d', '#7d8547', '#929152'];
  const color = greens[variant % greens.length];
  const sway = (variant % 3) - 1;
  line(ctx, [[x - 6, ground + 2], [x - 10 + sway, ground - 9]], color, 2);
  line(ctx, [[x - 2, ground + 2], [x - 3, ground - 15 + (variant % 2) * 2]], '#8c8b4b', 2.3);
  line(ctx, [[x + 2, ground + 2], [x + 5 + sway, ground - 11]], color, 2);
  line(ctx, [[x + 6, ground + 2], [x + 11 - sway, ground - 7]], '#a09a55', 1.8);
}

function drawGroundDecor(ctx, state, width) {
  const camera = state.cameraX;
  const step = 96;
  const first = Math.floor(camera / step) * step - step;
  for (let cell = first; cell < camera + width + step; cell += step) {
    const pick = sceneHash(cell, 23);
    if (pick < 0.16) continue;
    const x = cell + 16 + sceneHash(cell, 24) * 62;
    if (isNearGameplayProp(x, state)) continue;
    if (pick < 0.52) drawFlowerPatch(ctx, x, GROUND_Y, Math.floor(sceneHash(cell, 25) * 4));
    else if (pick < 0.68) drawGroundPumpkins(ctx, x, GROUND_Y);
    else if (pick < 0.82) drawGroundHay(ctx, x, GROUND_Y);
    else if (pick < 0.94) drawGrassTuft(ctx, x, GROUND_Y, Math.floor(sceneHash(cell, 28) * 9));
    else {
      for (let kernel = 0; kernel < 3; kernel += 1) {
        const kx = x + kernel * 7 - 7;
        ellipse(ctx, kx, GROUND_Y + 7 + (kernel % 2) * 3, 3.5, 2.2, '#edbd4e', '#916337', 1, -0.25);
      }
    }
  }
}

function drawSoftShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.filter = 'blur(9px)';
  const gradient = ctx.createLinearGradient(x - rx, y, x + rx, y);
  gradient.addColorStop(0, 'rgba(69, 43, 27, 0)');
  gradient.addColorStop(0.28, 'rgba(69, 43, 27, 0.16)');
  gradient.addColorStop(0.72, 'rgba(69, 43, 27, 0.12)');
  gradient.addColorStop(1, 'rgba(69, 43, 27, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLongShadows(ctx, state, width) {
  const camera = state.cameraX;
  for (const prop of state.course.scenery) {
    if (prop.x < camera - 380 || prop.x > camera + width + 380) continue;
    drawSoftShadow(ctx, prop.x + 18, GROUND_Y + 8, prop.kind === 'kitchen' ? 235 : 205, 16);
  }
  for (const fence of state.course.fences) {
    if (fence.x < camera - 150 || fence.x > camera + width + 150) continue;
    drawSoftShadow(ctx, fence.x - 46, GROUND_Y + 6, fence.width * 1.4, 8);
  }
  for (const cover of state.course.covers) {
    if (cover.x < camera - 100 || cover.x > camera + width + 100) continue;
    drawSoftShadow(ctx, cover.x - 20, GROUND_Y + 5, cover.width * 0.78, 7);
  }
  for (let x = KITCHEN_END + 120; x < FINISH_X + 470; x += 110) {
    if (x < camera - 250 || x > camera + width + 250) continue;
    drawSoftShadow(ctx, x - 70, GROUND_Y + 9, 118, 12);
  }
}

function drawAutumnLeaves(ctx, state, width) {
  const colors = ['#c96d36', '#dda344', '#a65a35', '#82904b', '#e9bd57'];
  for (let i = 0; i < 17; i += 1) {
    const drift = (state.time * (16 + i * 2) + i * 173) % (width + 90);
    const x = drift - 45;
    const y = 244 + sceneHash(i, 81) * 128 + Math.sin(state.time * 1.4 + i) * 7;
    drawLeaf(ctx, x, y, Math.sin(state.time * 0.7 + i) * 0.45, 0.42 + (i % 3) * 0.08, colors[i % colors.length]);
  }
}

function drawAmbientChickens(ctx, state, width) {
  for (let i = 0; i < 4; i += 1) {
    const edge = i < 2 ? 48 + i * 62 : width - 130 + (i - 2) * 65;
    const x = state.cameraX + edge + Math.sin(state.time * 0.45 + i) * 14;
    const y = 585 + sceneHash(i, 141) * 25;
    drawChicken(ctx, x, y, 2, Math.sin(state.time * 2 + i) > 0);
  }
}

function drawGrassBladeStrip(ctx, camera, width) {
  const first = Math.floor(camera / 24) * 24 - 24;
  for (let x = first; x < camera + width + 24; x += 24) {
    const variation = sceneHash(x, 26);
    const baseY = GROUND_Y + 10;
    const height = 7 + variation * 9;
    line(ctx, [[x, baseY], [x + 4, baseY - height]], '#66743e', 2.5);
    line(ctx, [[x + 5, baseY + 1], [x + 11, baseY - height * 0.55]], '#a49c55', 2);
    if (sceneHash(x, 27) > 0.55) line(ctx, [[x + 12, baseY], [x + 15, baseY - height * 0.8]], '#798149', 2);
  }
}

function drawForegroundDetail(ctx, camera, width) {
  for (let cell = Math.floor(camera / 75) * 75 - 75; cell < camera + width + 75; cell += 75) {
    const x = cell + sceneHash(cell, 150) * 40;
    const y = 655 + sceneHash(cell, 151) * 52;
    drawLeaf(ctx, x, y, sceneHash(cell, 152) * 6, 0.65 + sceneHash(cell, 153) * 0.5, ['#b44f2d', '#d68c32', '#e0b447'][Math.floor(sceneHash(cell, 154) * 3)]);
    polygon(ctx, [[x, 630], [x + 14, 630], [x - 86, 676], [x - 114, 678]], 'rgba(66, 39, 26, 0.10)', null);
  }
  const step = 40;
  const first = Math.floor(camera / step) * step - step;
  for (let cell = first; cell < camera + width + step; cell += step) {
    const pick = sceneHash(cell, 92);
    if (pick < 0.22) continue;
    const x = cell + 8 + sceneHash(cell, 93) * 18;
    const ground = 708;
    if (pick > 0.84) {
      for (let i = 0; i < 3; i += 1) {
        ellipse(ctx, x + i * 6 - 6, ground + (i % 2) * 2, 3.3, 2, '#edbd4e', '#916337', 1, -0.25);
      }
    } else {
      const height = 11 + sceneHash(cell, 94) * 8;
      const lean = (sceneHash(cell, 95) - 0.5) * 6;
      line(ctx, [[x - 7, ground + 2], [x - 10 + lean, ground - height * 0.72]], '#63713d', 2.3);
      line(ctx, [[x - 2, ground + 2], [x - 1 + lean, ground - height]], '#8c8b4b', 2.8);
      line(ctx, [[x + 3, ground + 2], [x + 7 + lean, ground - height * 0.78]], '#718044', 2.2);
      if (pick > 0.61) {
        ellipse(ctx, x + 10, ground + 1, 5.5, 3.8, '#c96b32', '#8d4e31', 1.2);
        line(ctx, [[x + 10, ground - 2], [x + 11, ground - 5]], '#607344', 1.8);
      }
    }
  }
}

function drawFence(ctx, fence) {
  const y = GROUND_Y;
  for (const postX of [fence.x + 8, fence.x + fence.width - 8]) {
    rounded(ctx, postX - 7, y - 58, 14, 61, 3, '#bb7741', COLORS.ink, 3);
    line(ctx, [[postX - 5, y - 53], [postX + 4, y - 46]], '#efbd69', 2);
  }
  rounded(ctx, fence.x, y - 49, fence.width, 13, 4, '#d29351', COLORS.ink, 3);
  rounded(ctx, fence.x, y - 23, fence.width, 13, 4, '#d29351', COLORS.ink, 3);
  line(ctx, [[fence.x + 4, y - 47], [fence.x + fence.width - 3, y - 39]], '#edc17c', 2);
}

function drawCrate(ctx, box) {
  rounded(ctx, box.x, box.top, box.width, box.height, 5, '#c88645', COLORS.ink, 4);
  line(ctx, [[box.x + 7, box.top + 7], [box.x + box.width - 7, box.top + box.height - 7]], '#875132', 4);
  line(ctx, [[box.x + box.width - 7, box.top + 7], [box.x + 7, box.top + box.height - 7]], '#875132', 4);
  line(ctx, [[box.x + 10, box.top + 11], [box.x + box.width - 12, box.top + 13]], '#e3b36f', 2);
}

function drawCover(ctx, cover) {
  const y = GROUND_Y;
  if (cover.kind === 'barrel') {
    ellipse(ctx, cover.x + cover.width / 2, y - cover.height + 9, cover.width / 2, 11, '#b66b3e', COLORS.ink, 4);
    rounded(ctx, cover.x, y - cover.height + 9, cover.width, cover.height - 10, 8, '#a95235', COLORS.ink, 4);
    ellipse(ctx, cover.x + cover.width / 2, y - cover.height + 10, cover.width / 2 - 6, 6, '#d29151', COLORS.ink, 2);
    for (const x of [cover.x + 10, cover.x + cover.width - 10]) line(ctx, [[x, y - cover.height + 14], [x, y - 7]], '#e1a357', 4);
  } else {
    rounded(ctx, cover.x, y - cover.height + 5, cover.width, cover.height - 5, 8, '#d19b4e', COLORS.ink, 4);
    for (let i = 0; i < 5; i += 1) {
      const x = cover.x + 11 + i * 17;
      line(ctx, [[x, y - 10], [x + 13, y - cover.height + 17]], '#efcf87', 3);
    }
    line(ctx, [[cover.x + 7, y - cover.height + 18], [cover.x + cover.width - 10, y - cover.height + 16]], '#e9bf70', 3);
  }
}

function drawMud(ctx, patch) {
  ctx.beginPath();
  ctx.moveTo(patch.x, GROUND_Y - 3);
  ctx.quadraticCurveTo(patch.x + patch.width * 0.18, GROUND_Y - 21, patch.x + patch.width * 0.41, GROUND_Y - 7);
  ctx.quadraticCurveTo(patch.x + patch.width * 0.74, GROUND_Y - 25, patch.x + patch.width, GROUND_Y - 4);
  ctx.lineTo(patch.x + patch.width, GROUND_Y + 8);
  ctx.lineTo(patch.x, GROUND_Y + 8);
  ctx.closePath(); ctx.fillStyle = '#76503a'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.stroke();
  ellipse(ctx, patch.x + patch.width * 0.67, GROUND_Y - 10, 14, 4, '#bd8056', 'transparent', 0);
}

// Screenshot-only joke: the foreground cover masks the rest of Tom.
function drawHidePeek(ctx, cover) {
  // Lift the staged silhouette clear of the barrel's raised rim and thick outline.
  const top = GROUND_Y - cover.height - 13;
  for (let i = 0; i < 5; i += 1) {
    ctx.save(); ctx.translate(cover.x + 32, top + 3); ctx.rotate(-0.78 + i * 0.38);
    ellipse(ctx, -12, -3, 14, 26, ['#a84e2a', '#d36b35', '#e9a63f', '#b55a30', '#efc25e'][i], COLORS.ink, 3, -0.24);
    ctx.restore();
  }
  ellipse(ctx, cover.x + 51, top + 4, 17, 18, '#c87c43', COLORS.ink, 4);
  ellipse(ctx, cover.x + 57, top - 6, 3.5, 4, '#fff5df', COLORS.ink, 2);
  ellipse(ctx, cover.x + 58, top - 6, 1.5, 2, COLORS.ink, COLORS.ink, 1);
}

function drawCorn(ctx, item) {
  ctx.save(); ctx.translate(item.x + item.width / 2, item.y + item.height / 2); ctx.rotate(-0.16);
  if (item.golden) { ctx.shadowColor = '#ffe381'; ctx.shadowBlur = 12; }
  ellipse(ctx, 0, 0, item.golden ? 11 : 9, item.golden ? 17 : 14, item.golden ? '#ffdf65' : '#f4c64c', COLORS.ink, 3);
  ctx.shadowBlur = 0;
  if (item.golden) {
    line(ctx, [[14, -24], [14, -10]], '#fff8d5', 3);
    line(ctx, [[7, -17], [21, -17]], '#fff8d5', 3);
  }
  for (let y = -8; y <= 8; y += 7) line(ctx, [[-5, y], [5, y + 1]], '#cf8c32', 2);
  line(ctx, [[-4, 10], [-14, 18], [-3, 16]], '#708047', 4);
  line(ctx, [[3, 10], [14, 17], [7, 15]], '#708047', 4);
  ctx.restore();
}

export function drawTurkey(ctx, turkey, time = 0, { muted = false } = {}) {
  const bob = turkey.grounded ? Math.sin(turkey.runTime * 12) * 3 : 0;
  const y = turkey.y + bob;
  const bodyY = y + (turkey.ducking ? 23 : 43);
  const headY = y + (turkey.ducking ? 6 : 20);
  const x = turkey.x;
  ctx.save();
  if (muted) ctx.globalAlpha = 0.5;
  if (turkey.invincible > 0 && Math.floor(time * 15) % 2 === 0) ctx.globalAlpha *= 0.55;
  const shapeProgress = turkey.shapeDuration > 0 ? turkey.shapeTimer / turkey.shapeDuration : 0;
  const easedShape = shapeProgress * shapeProgress * (3 - 2 * shapeProgress);
  const shapeX = 1 + ((turkey.shapeX ?? 1) - 1) * easedShape;
  const shapeY = 1 + ((turkey.shapeY ?? 1) - 1) * easedShape;
  ctx.translate(x + turkey.width / 2, y + turkey.height);
  ctx.scale(shapeX, shapeY);
  ctx.translate(-(x + turkey.width / 2), -(y + turkey.height));

  if (turkey.dashTime > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, turkey.dashTime / 0.1) * 0.78;
    line(ctx, [[x - 15, bodyY - 11], [x - 38, bodyY - 11]], '#fff1cb', 3);
    line(ctx, [[x - 18, bodyY + 1], [x - 49, bodyY + 1]], '#f5d394', 2.5);
    line(ctx, [[x - 11, bodyY + 12], [x - 31, bodyY + 12]], '#fff1cb', 2);
    ctx.restore();
  }

  // Tail fan, body and jaunty little feet.
  for (let i = 0; i < 5; i += 1) {
    ctx.save(); ctx.translate(x + 18, bodyY); ctx.rotate((-0.78 + i * 0.38) + Math.sin(turkey.runTime * 9) * 0.035);
    ellipse(ctx, -12, -3, 14, 26, ['#a84e2a', '#d36b35', '#e9a63f', '#b55a30', '#efc25e'][i], COLORS.ink, 3, -0.24);
    ctx.restore();
  }
  ellipse(ctx, x + 39, bodyY, 32, turkey.ducking ? 17 : 27, '#b75c31', COLORS.ink, 4, -0.1);
  ellipse(ctx, x + 40, bodyY + 4, 17, 9, '#e8ad6b', 'transparent', 0, -0.1);
  const wingLift = turkey.grounded ? Math.sin(turkey.runTime * 15) * 5 : -8;
  ellipse(ctx, x + 42, bodyY + wingLift, 17, 11, '#d8803d', COLORS.ink, 3, -0.26);
  for (let i = 0; i < 3; i += 1) line(ctx, [[x + 31 + i * 8, bodyY - 6 + wingLift], [x + 38 + i * 8, bodyY + wingLift]], '#f0bb70', 2);

  if (turkey.grounded && !turkey.ducking) {
    const stride = Math.sin(turkey.runTime * 16) * 7;
    line(ctx, [[x + 40, y + 62], [x + 38 + stride, y + 68], [x + 47 + stride, y + 68]], COLORS.ink, 4);
    line(ctx, [[x + 58, y + 61], [x + 60 - stride, y + 68], [x + 68 - stride, y + 68]], COLORS.ink, 4);
  }
  ellipse(ctx, x + 57, headY + 1, 19, 21, '#c87c43', COLORS.ink, 4);
  ellipse(ctx, x + 59, headY - 18, 17, 18, '#c87c43', COLORS.ink, 4);
  ellipse(ctx, x + 65, headY - 20, 3.5, 4, '#fff5df', COLORS.ink, 2);
  ellipse(ctx, x + 66, headY - 20, 1.5, 2, COLORS.ink, COLORS.ink, 1);
  ctx.beginPath(); ctx.moveTo(x + 73, headY - 16); ctx.lineTo(x + 88, headY - 11); ctx.lineTo(x + 72, headY - 7); ctx.closePath();
  ctx.fillStyle = '#e2a83a'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.stroke();
  ellipse(ctx, x + 58, headY - 2, 5, 8, '#c34839', COLORS.ink, 2, 0.3);
  line(ctx, [[x + 52, headY - 4], [x + 44, headY - 7], [x + 49, headY + 2]], '#d85742', 3);
  ctx.restore();
}

export function drawFarmer(ctx, farmer, time = 0) {
  const x = farmer.x;
  const y = farmer.y;
  const stride = Math.sin(farmer.runTime * 14) * 7;
  ctx.save();
  if (farmer.mode === 'lunge') {
    ctx.translate(x + farmer.width / 2, y + farmer.height / 2);
    ctx.rotate(-0.12);
    ctx.translate(-(x + farmer.width / 2), -(y + farmer.height / 2));
  }
  line(ctx, [[x + 22, y + 63], [x + 18 + stride, y + 85], [x + 11 + stride, y + 87]], '#473323', 7);
  line(ctx, [[x + 45, y + 63], [x + 48 - stride, y + 85], [x + 57 - stride, y + 87]], '#473323', 7);
  rounded(ctx, x + 12, y + 32, 43, 39, 8, '#557782', COLORS.ink, 4);
  rounded(ctx, x + 21, y + 29, 26, 31, 5, '#d1a251', COLORS.ink, 3);
  line(ctx, [[x + 21, y + 43], [x + 47, y + 43]], '#3f5f69', 4);
  ellipse(ctx, x + 34, y + 21, 17, 19, '#d99a69', COLORS.ink, 4);
  line(ctx, [[x + 39, y + 19], [x + 48, y + 21]], COLORS.ink, 2);
  ellipse(ctx, x + 39, y + 14, 2.5, 3, COLORS.ink, COLORS.ink, 1);
  // Straw hat with a stitched band.
  ctx.beginPath(); ctx.ellipse(x + 34, y + 5, 32, 8, -0.08, 0, Math.PI * 2); ctx.fillStyle = '#d59a38'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4; ctx.stroke();
  rounded(ctx, x + 16, y - 13, 37, 21, 9, '#d5a042', COLORS.ink, 3);
  line(ctx, [[x + 18, y + 1], [x + 50, y + 2]], '#b74c36', 4);
  // Arms and a clearly visible, bright steel carving knife.
  line(ctx, [[x + 17, y + 42], [x + 5, y + 58], [x - 4, y + 55]], '#d99a69', 7);
  const chopping = farmer.mode === 'decoyChop';
  const throwPose = farmer.presentationThrow;
  ctx.save();
  if (chopping) {
    ctx.translate(x + 49, y + 42);
    ctx.rotate(-0.6 + Math.sin(time * Math.PI * 2 / 0.32) * 0.8);
    ctx.translate(-x - 49, -y - 42);
  }
  line(ctx, throwPose
    ? [[x + 49, y + 42], [x + 64, y + 17], [x + 88, y + 1]]
    : [[x + 49, y + 42], [x + 62, y + 27], [x + 72, y + 29]], '#d99a69', 8);
  if (!throwPose) {
    rounded(ctx, x + 67, y + 23, 21, 7, 3, '#80502e', COLORS.ink, 2);
    ctx.beginPath(); ctx.moveTo(x + 84, y + 22); ctx.lineTo(x + 111, y + 17); ctx.lineTo(x + 87, y + 28); ctx.closePath();
    ctx.fillStyle = '#e9e2cf'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.stroke();
    line(ctx, [[x + 89, y + 24], [x + 105, y + 20]], '#8b9291', 2);
  } else ellipse(ctx, x + 89, y + 1, 5, 5, '#d99a69', COLORS.ink, 2);

  ctx.restore();
  const searching = farmer.mode === 'search' || farmer.mode === 'look' || farmer.mode === 'fallback';
  if (farmer.alert > 0 && !searching) {
    const progress = 1 - farmer.alert / 0.68;
    const scale = 0.86 + Math.min(0.14, progress * 0.14);
    const alpha = Math.min(1, farmer.alert / 0.16);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x + 36, y - 62); ctx.scale(scale, scale);
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const angle = i * Math.PI / 8 - Math.PI / 2;
      const radius = i % 2 === 0 ? 31 : 24;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = '#e85b3e'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 4; ctx.stroke();
    ellipse(ctx, 0, 0, 18, 20, '#fff1c8', COLORS.ink, 3);
    ctx.fillStyle = COLORS.ink; ctx.font = '1000 27px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  } else {
    const tell = searching ? '?' : '!';
    const tellFill = searching ? '#6686a0' : '#e8ad3e';
    rounded(ctx, x + 17, y - 51, 38, 32, 10, tellFill, COLORS.ink, 3);
    ctx.fillStyle = '#fff6de'; ctx.font = '1000 23px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(tell, x + 36, y - 28);
  }
  if (farmer.windup > 0) {
    rounded(ctx, x - 5, y - 119, 106, 28, 8, '#f6d46f', COLORS.ink, 3);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('KNIFE WIND-UP!', x + 48, y - 100);
    ctx.fillStyle = '#fff2d4'; ctx.fillRect(x + 3, y - 96, 88, 6);
    ctx.fillStyle = '#d85742'; ctx.fillRect(x + 3, y - 96, 88 * (1 - farmer.windup / 0.92), 6);
    const glint = 0.55 + Math.sin(time * 38) * 0.35;
    ctx.save(); ctx.globalAlpha *= glint; ctx.strokeStyle = '#fff8d5'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 91, y + 12); ctx.lineTo(x + 111, y + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 103, y + 8); ctx.lineTo(x + 102, y + 24); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSpeechBubble(ctx, text, x, y, width, withTail = true) {
  const height = 38;
  if (withTail) polygon(ctx, [[x + width * 0.48, y + height - 2], [x + width * 0.55, y + height - 2],
    [x + width * 0.515, y + height + 7]], '#fff0d4', COLORS.ink, 3);
  rounded(ctx, x, y, width, height, 10, '#fff0d4', COLORS.ink, 3);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + height / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawFarmerSpeech(ctx, state, width) {
  const speech = state.farmerSpeech;
  if (!speech || speech.time <= 0) return;
  ctx.save();
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  const bubbleWidth = Math.min(232, Math.max(164, ctx.measureText(speech.text).width + 28));
  const farmerScreenX = state.farmer.x - state.cameraX + state.farmer.width / 2;
  const x = Math.max(8, Math.min(width - bubbleWidth - 8, farmerScreenX - bubbleWidth / 2));
  const y = state.farmer.y - 143;
  const turkeyLeft = state.turkey.x - state.cameraX + 4;
  const turkeyRight = state.turkey.x - state.cameraX + state.turkey.width + 26;
  const turkeyTop = state.turkey.y - 20;
  const turkeyBottom = state.turkey.y + state.turkey.height + 8;
  const overlap = x < turkeyRight && x + bubbleWidth > turkeyLeft
    && y < turkeyBottom && y + 45 > turkeyTop;
  if (!overlap) drawSpeechBubble(ctx, speech.text, x + state.cameraX, y, bubbleWidth);
  ctx.restore();
}

function drawFlameHazard(ctx, flame, phase, time) {
  const x = flame.x;
  rounded(ctx, x - 10, GROUND_Y - 10, flame.width + 20, 16, 5, '#665342', COLORS.ink, 3);
  for (let i = 0; i < 4; i += 1) {
    const cx = x + 8 + i * 13;
    ellipse(ctx, cx, GROUND_Y - 3, 3, 3, '#d0a971', 'transparent', 0);
  }
  if (phase === 'warning') {
    const pulse = 0.72 + Math.sin(time * 12 + flame.offset) * 0.18;
    ctx.save(); ctx.globalAlpha = pulse;
    ellipse(ctx, x + flame.width / 2, GROUND_Y - 13, 52, 24, 'rgba(255, 142, 37, 0.22)', '#e57c32', 4);
    rounded(ctx, x - 1, GROUND_Y - 84, flame.width + 2, 29, 8, '#fff0c4', '#bd4f2d', 3);
    ctx.fillStyle = '#9b3929'; ctx.font = 'bold 18px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + flame.width / 2, GROUND_Y - 64);
    ctx.restore();
    const cycle = (time + flame.offset) % flame.period;
    const windup = Math.max(0, Math.min(1, (cycle - (flame.period - 0.55)) / 0.55));
    if (windup > 0) {
      const cx = x + flame.width / 2;
      const cy = GROUND_Y - 12;
      ctx.save(); ctx.globalAlpha = 0.35 + windup * 0.65;
      ctx.shadowColor = '#ff8b2f'; ctx.shadowBlur = 8 + windup * 26;
      ellipse(ctx, cx, cy, 5 + windup * 28, 3 + windup * 13,
        `rgba(255, ${Math.round(145 + windup * 72)}, 54, ${0.13 + windup * 0.34})`, '#f58739', 2 + windup * 2);
      ctx.shadowBlur = 0;
      for (let i = 0; i < 5; i += 1) {
        const angle = -Math.PI * 0.95 + i * Math.PI * 0.22 + Math.sin(time * 19 + i + flame.offset) * 0.08;
        const distance = 8 + windup * (12 + (i % 3) * 7);
        const sx = cx + Math.cos(angle) * distance;
        const sy = cy + Math.sin(angle) * distance;
        ellipse(ctx, sx, sy, 2 + windup * 1.5, 2 + windup * 1.5,
          i % 2 ? '#ffe392' : '#fff4ca', 'transparent', 0);
      }
      ctx.restore();
    }
  } else if (phase === 'flame') {
    const flicker = Math.sin(time * 23 + flame.offset) * 7;
    ctx.save(); ctx.shadowColor = '#ff7e25'; ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(x + 2, GROUND_Y - 8);
    ctx.quadraticCurveTo(x - 4, GROUND_Y - 54, x + 13, GROUND_Y - 79 - flicker);
    ctx.quadraticCurveTo(x + 11, GROUND_Y - 106, x + 26, GROUND_Y - 119);
    ctx.quadraticCurveTo(x + 45, GROUND_Y - 82 + flicker, x + flame.width - 2, GROUND_Y - 7);
    ctx.closePath(); ctx.fillStyle = '#ec4e29'; ctx.fill(); ctx.strokeStyle = '#8c3427'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 13, GROUND_Y - 5);
    ctx.quadraticCurveTo(x + 20, GROUND_Y - 53, x + 30, GROUND_Y - 83 - flicker * 0.6);
    ctx.quadraticCurveTo(x + 41, GROUND_Y - 51, x + flame.width - 11, GROUND_Y - 5);
    ctx.closePath(); ctx.fillStyle = '#ffd35b'; ctx.fill();
    ctx.restore();
  }
}

function drawKnife(ctx, knife) {
  const scale = knife.presentationScale || 0.58;
  ctx.save(); ctx.translate(knife.x, knife.y); ctx.rotate(-0.16); ctx.scale(scale, scale);
  if (knife.presentationScale) {
    ctx.beginPath(); ctx.moveTo(-70, 34); ctx.quadraticCurveTo(-31, -18, 7, -10);
    ctx.strokeStyle = 'rgba(255, 235, 184, 0.92)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-53, 35); ctx.quadraticCurveTo(-23, 1, 2, -3);
    ctx.strokeStyle = 'rgba(221, 135, 50, 0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); ctx.shadowColor = '#fff1b7'; ctx.shadowBlur = 13;
  }
  rounded(ctx, -8, -6, 24, 12, 4, '#75452c', COLORS.ink, 2.4);
  for (let i = 0; i < 3; i += 1) line(ctx, [[-3 + i * 5, -5], [-3 + i * 5, 5]], '#d6a36a', 1.2);
  ctx.beginPath(); ctx.moveTo(13, -9); ctx.lineTo(61, -3); ctx.lineTo(15, 5); ctx.closePath();
  ctx.fillStyle = '#f8f5e9'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2.5; ctx.stroke();
  line(ctx, [[20, -2], [48, -4]], '#8e9793', 2);
  if (knife.presentationScale) ctx.restore();
  ctx.restore();
}

function drawGate(ctx, x) {
  const y = GROUND_Y;
  for (const px of [x, x + 116]) {
    rounded(ctx, px, y - 150, 20, 153, 5, '#804b2d', COLORS.ink, 4);
    line(ctx, [[px + 5, y - 145], [px + 13, y - 134]], '#c88b4e', 3);
  }
  rounded(ctx, x - 11, y - 156, 158, 20, 6, '#915534', COLORS.ink, 4);
  for (const px of [x + 31, x + 62, x + 91]) rounded(ctx, px, y - 126, 11, 125, 4, '#a36a3b', COLORS.ink, 3);
  line(ctx, [[x + 10, y - 75], [x + 106, y - 75]], '#603c29', 5);
  rounded(ctx, x + 53, y - 99, 18, 21, 9, '#e3a33c', COLORS.ink, 3);
  ctx.save(); ctx.translate(x + 54, y - 174); ctx.rotate(-0.09);
  rounded(ctx, -38, -23, 85, 31, 4, '#fff0cd', COLORS.ink, 3);
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FREEDOM!', 4, -2);
  ctx.restore();
}

function drawNearMiss(ctx, cue) {
  if (!cue || cue.time <= 0) return;
  const progress = 1 - cue.time / 0.42;
  ctx.save(); ctx.globalAlpha = Math.min(1, cue.time * 4);
  ctx.translate(cue.x, cue.y - 15 - progress * 18);
  for (let i = -1; i <= 1; i += 1) {
    ctx.save(); ctx.translate(i * 6, Math.abs(i) * 2); ctx.rotate(i * 0.36 - 0.18);
    ellipse(ctx, 0, 0, 2.5, 6, i === 0 ? '#fff1c8' : '#f6dca7', '#9d7047', 1);
    line(ctx, [[0, -4], [0, 4]], '#a77a50', 0.8);
    ctx.restore();
  }
  ctx.fillStyle = '#fff4d5'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2;
  ctx.font = '1000 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeText('PHEW!', 0, -14); ctx.fillText('PHEW!', 0, -14);
  ctx.restore();
}

function drawLeaf(ctx, x, y, angle, scale, fill) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-2, -10, 10, -2);
  ctx.quadraticCurveTo(3, 10, -10, 0); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.stroke();
  line(ctx, [[-8, 0], [7, -2]], '#f2d69a', 1.2);
  ctx.restore();
}

function drawEscapeBurst(ctx, state) {
  const remaining = state.feedback?.celebration ?? 0;
  if (!state.escaped || remaining <= 0) return;
  const progress = 1 - remaining / 1.35;
  const cx = FINISH_X + 33;
  const cy = GROUND_Y - 132;
  const colors = ['#8b9d52', '#c5a449', '#d86e3a', '#68824d'];
  for (let i = 0; i < 12; i += 1) {
    const angle = i * Math.PI * 2 / 12 - Math.PI / 2;
    const radius = 27 + progress * 45;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius * 0.72;
    drawLeaf(ctx, x, y, angle + progress * 0.65, 0.72 + (i % 3) * 0.1, colors[i % colors.length]);
  }
}

function drawEscapeBurstFront(ctx, state) {
  const remaining = state.feedback?.celebration ?? 0;
  if (!state.escaped || remaining <= 0) return;
  const progress = 1 - remaining / 1.35;
  const cx = FINISH_X + 33 - state.cameraX;
  const cy = GROUND_Y - 20;
  const colors = ['#8b9d52', '#c5a449', '#d86e3a', '#68824d'];
  for (let i = 0; i < 9; i += 1) {
    const angle = i * Math.PI * 2 / 9 - Math.PI / 2;
    const radius = 29 + progress * 44;
    drawLeaf(ctx, cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * 0.72,
      angle + progress * 0.65, 0.78, colors[i % colors.length]);
  }
}

function drawFeedbackOverlay(ctx, state, width) {
  const feedback = state.feedback;
  if (!feedback) return;
  if (feedback.spotted > 0) {
    const alpha = Math.min(1, feedback.spotted / 0.16);
    ctx.save(); ctx.globalAlpha *= alpha;
    rounded(ctx, width / 2 - 103, 157, 206, 43, 11, '#f6c04d', COLORS.ink, 4);
    ctx.fillStyle = COLORS.ink; ctx.font = '1000 22px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SPOTTED!', width / 2, 186);
    ctx.restore();
  }
  if (feedback.redFlash > 0) {
    const intensity = feedback.redFlash / 0.28;
    const gradient = ctx.createRadialGradient(width / 2, 360, Math.min(width, 720) * 0.22,
      width / 2, 360, Math.max(width, 720) * 0.76);
    gradient.addColorStop(0, 'rgba(157, 22, 25, 0)');
    gradient.addColorStop(0.58, `rgba(157, 22, 25, ${0.05 * intensity})`);
    gradient.addColorStop(1, `rgba(157, 22, 25, ${0.52 * intensity})`);
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, 720);
  }
}

export function drawWorld(ctx, state, width, { speech = true, endShot = false, hidePeek = false, poults = true, followersOnly = false } = {}) {
  const shake = feedbackShake(state.feedback);
  ctx.save(); ctx.translate(shake.x, shake.y);
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y + 30);
  const stage = state.turkey.x < FARM_END ? 0 : state.turkey.x < BARN_END ? 1 : 2;
  const skies = [
    ['#f4c879', '#ffe5aa', '#f4cc80'],
    ['#d99b68', '#f5d29a', '#dfae72'],
    ['#9d6562', '#df8e67', '#f2bd78'],
  ][stage];
  sky.addColorStop(0, skies[0]); sky.addColorStop(0.66, skies[1]); sky.addColorStop(1, skies[2]);
  ctx.fillStyle = sky; ctx.fillRect(-18, -18, width + 36, 756);
  const sunGlow = ctx.createRadialGradient(width - 105, 108, 8, width - 105, 108, 145);
  sunGlow.addColorStop(0, 'rgba(255, 237, 175, 0.72)');
  sunGlow.addColorStop(0.36, 'rgba(255, 196, 96, 0.25)');
  sunGlow.addColorStop(1, 'rgba(255, 174, 77, 0)');
  ctx.fillStyle = sunGlow; ctx.fillRect(width - 260, -42, 310, 310);
  ellipse(ctx, width - 105, 108, 43, 43, '#f4ad45', '#a45a31', 4);
  for (let i = 0; i < 9; i += 1) {
    const a = i * Math.PI * 2 / 9;
    line(ctx, [[width - 105 + Math.cos(a) * 54, 108 + Math.sin(a) * 54], [width - 105 + Math.cos(a) * 68, 108 + Math.sin(a) * 68]], '#ab673a', 3);
  }
  ctx.save(); ctx.translate(-state.cameraX, 0);
  drawScenery(ctx, state, width);
  ctx.save(); ctx.translate(state.cameraX, 0); drawAutumnLeaves(ctx, state, width); ctx.restore();
  const groundColors = [
    ['#8e6c3e', '#89934d', '#536038'],
    ['#876347', '#858b4f', '#4f613b'],
    ['#785345', '#927a50', '#504c39'],
  ][stage];
  const groundEnd = endShot ? Math.max(FINISH_X + 500, state.cameraX + width + 100) : FINISH_X + 500;
  ctx.fillStyle = groundColors[0]; ctx.fillRect(0, GROUND_Y, groundEnd, 100);
  ctx.fillStyle = groundColors[1]; ctx.fillRect(0, GROUND_Y, groundEnd, 14);
  const groundLight = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 72);
  groundLight.addColorStop(0, 'rgba(255, 213, 128, 0.16)');
  groundLight.addColorStop(0.7, 'rgba(244, 176, 85, 0.035)');
  groundLight.addColorStop(1, 'rgba(244, 176, 85, 0)');
  ctx.fillStyle = groundLight; ctx.fillRect(0, GROUND_Y, groundEnd, 80);
  line(ctx, [[0, GROUND_Y + 13], [groundEnd, GROUND_Y + 13]], groundColors[2], 3);
  drawLongShadows(ctx, state, width);
  drawGroundDecor(ctx, state, width);
  drawAmbientChickens(ctx, state, width);
  drawGrassBladeStrip(ctx, state.cameraX, width);
  drawForegroundDetail(ctx, state.cameraX, width);
  if (state.turkey.hidden) {
    const peekCover = hidePeek && state.course.covers.find((cover) =>
      state.turkey.x >= cover.x && state.turkey.x <= cover.x + cover.width);
    if (peekCover) {
      drawHidePeek(ctx, peekCover);
      drawPoult(ctx, { x: peekCover.x + peekCover.width - 4, y: GROUND_Y - peekCover.height + 1, id: 0 }, state.time, 1.25);
    }
    else drawTurkey(ctx, state.turkey, state.time, { muted: true });
  }
  if (stage === 2) {
    for (let x = Math.floor(Math.max(state.cameraX, BARN_END) / 96) * 96; x < state.cameraX + width + 96; x += 96) {
      line(ctx, [[x, GROUND_Y + 15], [x + 17, GROUND_Y + 100]], '#755a45', 2);
      line(ctx, [[x + 23, GROUND_Y + 42], [x + 35, GROUND_Y + 45]], '#b99b68', 3);
    }
  }
  for (const patch of state.course.mud) if (patch.x + patch.width >= state.cameraX - 20 && patch.x <= state.cameraX + width + 20) drawMud(ctx, patch);
  for (const fence of state.course.fences) if (fence.x + fence.width >= state.cameraX - 100 && fence.x <= state.cameraX + width + 100) drawFence(ctx, fence);
  for (const box of state.course.platforms) if (box.x + box.width >= state.cameraX - 100 && box.x <= state.cameraX + width + 100) drawCrate(ctx, box);
  for (const cover of state.course.covers) if (cover.x + cover.width >= state.cameraX - 100 && cover.x <= state.cameraX + width + 100) drawCover(ctx, cover);
  for (const flame of state.course.flames) {
    if (flame.x + flame.width < state.cameraX - 100 || flame.x > state.cameraX + width + 100) continue;
    drawFlameHazard(ctx, flame, getFlamePhase(flame, state.time), state.time);
  }
  for (const knife of state.knives) drawKnife(ctx, knife);
  for (const item of state.course.corn) if (!item.collected && item.x > state.cameraX - 40 && item.x < state.cameraX + width + 40) drawCorn(ctx, item);
  if (poults) {
    for (const poult of state.poults) {
      if (followersOnly && poult.status !== 'following') continue;
      if (poult.status === 'gone' || poult.x < state.cameraX - 50 || poult.x > state.cameraX + width + 50) continue;
      // The play vignette's open foreground keeps the train below the fixed actors.
      const visiblePoult = followersOnly ? {
        ...poult,
        y: poult.y + 64 - Math.abs(Math.sin(state.time * 12 - poult.id * 0.9)) * 10,
      } : poult;
      drawPoult(ctx, visiblePoult, state.time, 2, {
        nest: poult.status === 'waiting',
        panic: poult.status === 'lost',
      });
    }
  }
  for (const x of [FARM_END, BARN_END]) {
    line(ctx, [[x, 510], [x, GROUND_Y]], '#8c5330', 3);
    rounded(ctx, x - 62, 457, 124, 37, 8, '#fff0d4', COLORS.ink, 3);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 20px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(x === FARM_END ? 'THE BARN' : 'THE KITCHEN', x, 482);
  }
  for (let x = KITCHEN_END + 120; x < FINISH_X + 470; x += 110) drawTree(ctx, x, GROUND_Y + 12, 1.05, x % 2 ? '#586f45' : '#6f8049');
  if (!endShot) drawGate(ctx, FINISH_X - 25);
  ctx.save();
  if (state.farmer.presentationScale) {
    const cx = state.farmer.x + state.farmer.width / 2;
    const cy = state.farmer.y + state.farmer.height;
    ctx.translate(cx, cy); ctx.scale(state.farmer.presentationScale, state.farmer.presentationScale); ctx.translate(-cx, -cy);
  }
  drawFarmer(ctx, state.farmer, state.time);
  ctx.restore();
  if (!state.turkey.hidden && !endShot) {
    const kick = state.feedback?.knockback > 0 ? state.feedback.knockback / 0.26 : 0;
    ctx.save(); ctx.translate(-18 * kick, -5 * kick);
    if (state.turkey.presentationScale) {
      const cx = state.turkey.x + state.turkey.width / 2;
      const cy = state.turkey.y + state.turkey.height;
      ctx.translate(cx, cy); ctx.scale(state.turkey.presentationScale, state.turkey.presentationScale); ctx.translate(-cx, -cy);
    }
    drawTurkey(ctx, state.turkey, state.time);
    ctx.restore();
  }
  drawDecoy(ctx, state);
  for (const popup of state.combo.popups) {
    ctx.save(); ctx.globalAlpha = Math.min(1, popup.time * 4);
    ctx.font = '1000 25px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 5; ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = '#ffe3a0'; ctx.fillText(popup.text, popup.x, popup.y); ctx.restore();
  }
  drawNearMiss(ctx, state.feedback?.nearMiss);
  if (speech) drawFarmerSpeech(ctx, state, width);
  drawEscapeBurst(ctx, state);
  ctx.restore();
  ctx.restore();

  if (state.bumpFlash > 0) {
    rounded(ctx, width / 2 - 146, 145, 292, 48, 10, '#fff0d4', COLORS.ink, 3);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 22px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BONK!  Jump the fence!', width / 2, 177);
  }
  if (state.caughtFlash > 0) {
    ctx.save(); ctx.globalAlpha = state.caughtFlash / 0.48;
    rounded(ctx, width / 2 - 150, 212, 300, 44, 10, '#b84b38', COLORS.ink, 3);
    ctx.fillStyle = COLORS.cream; ctx.font = 'bold 21px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    const message = state.hitKind === 'flame' ? 'Oven flame! Watch the glow!' : state.hitKind === 'knife' ? 'A carving knife clipped you!' : 'The farmer grabbed your tail!';
    ctx.fillText(message, width / 2, 240);
    ctx.restore();
  }
  if (state.stageIntro) {
    const intro = state.stageIntro;
    const alpha = Math.min(1, (2.65 - intro.time) * 7, intro.time * 3);
    ctx.save(); ctx.globalAlpha = Math.max(0.35, alpha);
    rounded(ctx, width / 2 - 244, 240, 488, 120, 18, '#fff0d4', COLORS.ink, 5);
    ctx.fillStyle = COLORS.orange; ctx.font = '1000 35px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(intro.name.toUpperCase(), width / 2, 285);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillText(intro.tip, width / 2, 326);
    ctx.restore();
  }
  drawFeedbackOverlay(ctx, state, width);
}

function panel(ctx, width, y, height, fill = '#fff0d4') {
  rounded(ctx, width / 2 - 310, y, 620, height, 18, fill, COLORS.ink, 6);
  line(ctx, [[width / 2 - 280, y + 14], [width / 2 + 280, y + 14]], '#dfa95b', 3);
}

export function drawTitle(ctx, state, width) {
  drawWorld(ctx, state, width, { speech: false, poults: false });
  ctx.fillStyle = 'rgba(68, 39, 27, 0.18)'; ctx.fillRect(0, 0, width, 720);
  const uiScale = Math.min(1, (width - 24) / 640);
  ctx.save();
  ctx.translate(width / 2, 360);
  ctx.scale(uiScale, uiScale);
  ctx.translate(-width / 2, -360);
  panel(ctx, width, 36, 668);
  ctx.save(); ctx.translate(width / 2, 120); ctx.rotate(-0.018);
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = '1000 46px Trebuchet MS, sans-serif';
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 9; ctx.strokeText('THE GREAT', 0, 0);
  ctx.fillStyle = COLORS.orange; ctx.fillText('THE GREAT', 0, 0);
  ctx.font = '1000 60px Trebuchet MS, sans-serif'; ctx.strokeText('GOBBLE ESCAPE', 0, 64);
  ctx.fillStyle = '#d46e32'; ctx.fillText('GOBBLE ESCAPE', 0, 64);
  ctx.restore();

  // A painted farmyard vignette inside the existing cover, behind the heroes.
  ctx.save(); ctx.beginPath(); ctx.rect(width / 2 - 300, 211, 600, 160); ctx.clip();
  const coverSky = ctx.createLinearGradient(0, 211, 0, 371);
  coverSky.addColorStop(0, '#edb45f'); coverSky.addColorStop(1, '#f5d88f');
  ctx.fillStyle = coverSky; ctx.fillRect(width / 2 - 300, 211, 600, 160);
  for (let i = 0; i < 9; i += 1) drawTree(ctx, width / 2 - 315 + i * 81, 351, 0.85 + i % 3 * 0.12, ['#b64e32', '#d48435', '#dbab43'][i % 3]);
  drawRedBarn(ctx, width / 2 + 136, 349, 0.52);
  ctx.fillStyle = '#a3914a'; ctx.fillRect(width / 2 - 300, 348, 600, 28);
  for (let i = 0; i < 7; i += 1) {
    const x = width / 2 - 285 + i * 96;
    line(ctx, [[x, 332], [x + 95, 332]], '#d1a365', 4);
    line(ctx, [[x, 324], [x, 353]], '#795234', 4);
    drawGroundPumpkins(ctx, x + 20, 364);
    drawScenicHayStack(ctx, x + 57, 359, 0.8);
  }
  drawChicken(ctx, width / 2 - 265, 364, 2);
  drawChicken(ctx, width / 2 - 185, 366, 2);
  drawBird(ctx, width / 2 - 197, 231, 0.6);
  for (let i = 0; i < 8; i += 1) drawLeaf(ctx, width / 2 - 270 + i * 76, 243 + i % 3 * 32, i * 0.7 + state.time * 0.3, 0.5, '#b95130');
  ctx.restore();

  // Keep the banner actor below the headline; clip away his alert tell.
  ctx.save(); ctx.beginPath(); ctx.rect(width / 2 - 300, 207, 600, 164); ctx.clip();
  drawFarmer(ctx, { x: width / 2 - 127, y: 223, runTime: 1.2 }, 0);
  ctx.restore();
  drawTurkey(ctx, { x: width / 2 + 16, y: 249, grounded: true, ducking: false, runTime: 1.5, invincible: 0, width: 70, height: 62 }, 0);
  const tagline = 'DINNER IS CHASING YOU!';
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 27px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  const taglineWidth = ctx.measureText(tagline).width;
  const taglinePadding = 22;
  rounded(ctx, width / 2 - taglineWidth / 2 - taglinePadding, 382, taglineWidth + taglinePadding * 2, 51, 13, '#e8ad3e', COLORS.ink, 4);
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 27px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(tagline, width / 2, 416);

  const features = ['HIDE IN HAY & BARRELS', 'DASH PAST DANGER', 'COMBO CORN x5',
    'DROP A DECOY', '3 STAGES TO THE GATE', 'RESCUE THE POULTS'];
  features.forEach((feature, index) => {
    const x = width / 2 - 290 + index % 3 * 195;
    const y = 439 + Math.floor(index / 3) * 32;
    rounded(ctx, x, y, 190, 27, 9, ['#a56c3e', '#d9823f', '#b87d29', '#a56c3e', '#718047', '#a56c3e'][index], COLORS.ink, 2.5);
    ctx.fillStyle = '#fff4d8'; ctx.font = 'bold 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(feature, x + 95, y + 18);
  });
  ctx.textBaseline = 'alphabetic';
  const prompt = Math.floor(state.time * 1.4) % 2 === 0 ? 'CLICK OR PRESS ENTER TO START' : 'CLICK OR PRESS ENTER  ›';
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 22px Trebuchet MS, sans-serif'; ctx.fillText(prompt, width / 2, 524);
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('← / → or A / D   RUN', width / 2, 551);
  ctx.fillText('SPACE or W   JUMP   •   ↓ or S   DUCK / HIDE', width / 2, 579);
  ctx.fillText('SHIFT   DASH   •   GRAB CORN   •   DODGE THE FARMER', width / 2, 607);
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText('E  DROP A DECOY (15 CORN)', width / 2, 634);
  ctx.fillText('CHAIN CORN FAST FOR COMBO x5', width / 2, 660);
  ctx.font = 'italic 16px Trebuchet MS, sans-serif';
  ctx.fillText('Duck behind hay and barrels to disappear!', width / 2, 686);
  ctx.restore();
}

export function drawEnd(ctx, state, width, escaped, { endShot = false } = {}) {
  drawWorld(ctx, state, width, { speech: false, endShot, poults: !endShot });
  ctx.fillStyle = 'rgba(54, 31, 22, 0.32)'; ctx.fillRect(0, 0, width, 720);
  if (endShot) {
    // Screenshot-only staging; neither the world coordinates nor the results panel move.
    // Conservative local bounds with strokes: gate [-14,150] x [-204,6],
    // Tom [-5,213] x [-178,6]. Keep both clear of the panel, even on narrow frames.
    const beside = width >= 1120;
    const sceneScale = beside ? Math.min(1, (width / 2 - 344) / 246) : Math.min(0.65, (width - 32) / 246);
    const sceneX = beside ? width / 2 + 350 : width / 2 - 108 * sceneScale;
    const sceneY = beside ? 630 : 700;
    ctx.save(); ctx.translate(sceneX, sceneY); ctx.scale(sceneScale, sceneScale);
    ctx.save(); ctx.translate(0, -GROUND_Y); drawGate(ctx, 0); ctx.restore();
    ctx.save(); ctx.translate(32, -140); ctx.scale(2, 2);
    drawTurkey(ctx, { ...state.turkey, x: 0, y: 0, runTime: 0 }, state.time);
    ctx.restore();
    // One clear ground row below the gate and Tom, with a chick-width gap.
    for (const x of [-78, 22, 122, 222]) drawPoult(ctx, { x, y: 60, id: x }, state.time, 2);
    ctx.restore();
  }
  const uiScale = Math.min(1, (width - 24) / 640);
  ctx.save();
  ctx.translate(width / 2, 360);
  ctx.scale(uiScale, uiScale);
  ctx.translate(-width / 2, -360);
  panel(ctx, width, 177, 400, escaped ? '#fff0d4' : '#f5dfbd');
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = '1000 58px Trebuchet MS, sans-serif'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 9;
  const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
  ctx.strokeText(title, width / 2, 260);
  ctx.fillStyle = escaped ? '#d46e32' : '#a84c34'; ctx.fillText(title, width / 2, 260);
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 25px Trebuchet MS, sans-serif';
  ctx.fillText(escaped ? 'You made it to the forest!' : 'The farmer caught up this time.', width / 2, 319);
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.fillText(`FINAL SCORE   ${state.score}`, width / 2, escaped ? 351 : 361);
  ctx.font = 'bold 19px Trebuchet MS, sans-serif';
  if (escaped) {
    ctx.fillText(`DISTANCE   ${Math.floor(state.turkey.x / 50)} m`, width / 2, 380);
    ctx.fillText(`POULTS SAVED   ${state.poultsSaved}/${state.poults.length}`, width / 2, 402);
    ['FARMYARD', 'BARN', 'KITCHEN'].forEach((stage, index) => {
      const x = width / 2 - 206 + index * 140;
      rounded(ctx, x, 416, 132, 25, 7, '#fff4d8', '#bd773d', 2);
      line(ctx, [[x + 10, 428], [x + 14, 432], [x + 21, 424]], '#9a5d2f', 2.5);
      ctx.fillStyle = COLORS.ink; ctx.font = 'bold 13px Trebuchet MS, sans-serif';
      ctx.fillText(stage, x + 78, 433);
    });
    rounded(ctx, width / 2 - 180, 502, 360, 58, 13, '#e8ad3e', COLORS.ink, 4);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.fillText('RUN AGAIN  ·  R', width / 2, 539);
  } else {
    ctx.fillText(`DISTANCE   ${Math.floor(state.turkey.x / 50)} m      STAGE   ${getStage(state.turkey.x).name.toUpperCase()}`, width / 2, 394);
    rounded(ctx, width / 2 - 180, 502, 360, 58, 13, '#e8ad3e', COLORS.ink, 4);
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.fillText('RUN AGAIN  ·  R', width / 2, 539);
  }
  const feats = [
    ['POULT SAVER', escaped && state.poultsSaved >= 4],
    ['COMBO KING', state.combo.reachedFive],
    ['UNTOUCHED', state.hitsTaken === 0],
  ];
  feats.forEach(([name, earned], index) => {
    const x = width / 2 - 254 + index * 172;
    rounded(ctx, x, 458, 164, 30, 9, earned ? '#e8ad3e' : '#d1cbc0', earned ? '#9a5d2f' : '#9b968d', 2);
    ctx.fillStyle = earned ? COLORS.ink : '#79766f'; ctx.font = 'bold 14px Trebuchet MS, sans-serif';
    ctx.fillText(name, x + 82, 478);
  });
  ctx.restore();
  if (!escaped && state.farmerSpeech?.text === 'Gotcha, Tom!' && state.farmerSpeech.time > 0) {
    drawSpeechBubble(ctx, 'Gotcha, Tom!', width / 2 - 112, 126, 224, false);
  }
  if (escaped) drawEscapeBurstFront(ctx, state);
}

export function getEndButtonBounds(width) {
  const uiScale = Math.min(1, (width - 24) / 640);
  return {
    x: width / 2 - 180 * uiScale,
    y: 360 + (502 - 360) * uiScale,
    width: 360 * uiScale,
    height: 58 * uiScale,
  };
}

export function drawPause(ctx, width) {
  ctx.fillStyle = 'rgba(54, 31, 22, 0.36)'; ctx.fillRect(0, 0, width, 720);
  panel(ctx, width, 254, 216, '#fff0d4');
  ctx.textAlign = 'center'; ctx.fillStyle = COLORS.orange; ctx.strokeStyle = COLORS.ink;
  ctx.font = '1000 50px Trebuchet MS, sans-serif'; ctx.lineWidth = 8;
  ctx.strokeText('PAUSED', width / 2, 335); ctx.fillText('PAUSED', width / 2, 335);
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillText('Press P or Esc to hop back in', width / 2, 404);
}

function drawDecoy(ctx, state) {
  const decoy = state.decoy.active;
  if (decoy) {
    const { x, y } = decoy;
    line(ctx, [[x + 24, y], [x + 24, y - 91]], '#80502e', 7);
    line(ctx, [[x - 17, y - 65], [x + 66, y - 65]], '#80502e', 6);
    rounded(ctx, x + 5, y - 78, 39, 48, 8, '#b97639', COLORS.ink, 3);
    for (let i = 0; i < 6; i++) line(ctx, [[x + 9 + i * 6, y - 31], [x + 4 + i * 8, y - 18]], '#e8bd60', 3);
    ellipse(ctx, x + 24, y - 94, 19, 19, '#e8bd60', COLORS.ink, 3);
    line(ctx, [[x + 15, y - 98], [x + 20, y - 92], [x + 15, y - 92], [x + 20, y - 98]], COLORS.ink, 2);
    line(ctx, [[x + 29, y - 98], [x + 34, y - 92], [x + 29, y - 92], [x + 34, y - 98]], COLORS.ink, 2);
    line(ctx, [[x + 16, y - 85], [x + 32, y - 85]], COLORS.ink, 2);
    rounded(ctx, x - 4, y - 116, 57, 10, 4, '#d59a38', COLORS.ink, 3);
    rounded(ctx, x + 8, y - 132, 30, 18, 5, '#d59a38', COLORS.ink, 3);
    drawCorn(ctx, { x: x + 11, y: y - 70, width: 25, height: 29 });
  }
  for (const p of state.decoy.straw) {
    ctx.save(); ctx.globalAlpha = Math.min(1, p.time * 4);
    line(ctx, [[p.x, p.y], [p.x + p.vx * 0.06, p.y - 6]], '#f6d77b', 3); ctx.restore();
  }
}
