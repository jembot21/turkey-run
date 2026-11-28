import { COMBO_WINDOW } from './combo.js';
import { DECOY_COST } from './decoy.js';
import { COLORS, drawPoult } from './art.js';
import { FINISH_X, getStage } from './world.js';

function roundBox(ctx, x, y, w, h, fill = '#fff0d4') {
  const r = Math.min(13, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.stroke();
}

function label(ctx, text, x, y, size = 15, align = 'left', color = COLORS.ink) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function farmerReadout(farmer) {
  const searching = ['search', 'look', 'fallback'].includes(farmer.mode);
  return `JED: ${farmer.mode.startsWith('decoy') ? 'DECOY' : searching ? 'SEARCHING' : 'CHASE'}`;
}

function drawPoultCounter(ctx, state, x, y, compact = false) {
  const count = state.poults.filter((poult) => poult.status === 'following').length;
  drawPoult(ctx, { x, y: y - 1, id: -1 }, 0, compact ? 0.55 : 0.68);
  label(ctx, `POULTS ${count}/6`, x + (compact ? 11 : 14), y, compact ? 10 : 12);
}

export function drawHUD(ctx, state, width, muted, { showPoultCounter = true, showDepth = true } = {}) {
  const turkey = state.turkey;
  const distance = Math.max(0, Math.floor(turkey.x / 50));
  const stage = getStage(turkey.x);
  const compact = width < 760;
  let muteButton;

  if (compact) {
    roundBox(ctx, 12, 12, width - 24, 83, 'rgba(255, 242, 212, 0.96)');
    label(ctx, 'CORN', 25, 36, 13);
    label(ctx, String(state.score).padStart(3, '0'), 25, 69, 27);
    label(ctx, 'DISTANCE', width / 2, 36, 13, 'center');
    label(ctx, `${distance} m`, width / 2, 68, 27, 'center');
    label(ctx, 'LIVES', width - 27, 36, 13, 'right');
    label(ctx, '♥'.repeat(state.lives) + '♡'.repeat(3 - state.lives), width - 27, 68, 22, 'right', '#b94d39');
    if (showPoultCounter) drawPoultCounter(ctx, state, 108, 92, true);
    roundBox(ctx, 14, 105, Math.max(120, width - 116), 43, '#fff0d4');
    label(ctx, stage.name.toUpperCase(), 26, 133, 15);
    const progressX = 26 + Math.min(132, width * 0.35);
    const progressW = Math.max(44, width - progressX - 103);
    roundedBar(ctx, progressX, 119, progressW, 15, (turkey.x % (stage.index === 0 ? 2200 : 2100)) / 2200);
    muteButton = { x: width - 91, y: 105, width: 77, height: 43 };
    roundBox(ctx, muteButton.x, muteButton.y, muteButton.width, muteButton.height, '#f2d39c');
    label(ctx, muted ? '♪ OFF' : '♪ ON', muteButton.x + muteButton.width / 2, 133, 15, 'center');
    roundBox(ctx, 14, 157, width - 28, 36, '#fff0d4');
    label(ctx, farmerReadout(state.farmer), 25, 181, 12);
    roundedBar(ctx, 137, 167, Math.max(58, width - 162), 15, turkey.stamina / 100, '#d77a35');
  } else {
    roundBox(ctx, 25, 22, 358, 112, 'rgba(255, 242, 212, 0.96)');
    label(ctx, 'CORN', 43, 49, 14);
    label(ctx, String(state.score).padStart(3, '0'), 43, 82, 29);
    label(ctx, 'DISTANCE', 156, 49, 14);
    label(ctx, `${distance} m`, 156, 82, 27);
    label(ctx, 'LIVES', 335, 49, 13, 'right');
    label(ctx, '♥'.repeat(state.lives) + '♡'.repeat(3 - state.lives), 358, 82, 23, 'right', '#b94d39');
    if (showPoultCounter) drawPoultCounter(ctx, state, 51, 121);
    const bx = width - 330;
    roundBox(ctx, bx, 22, 305, 112, 'rgba(255, 242, 212, 0.96)');
    label(ctx, stage.name.toUpperCase(), bx + 17, 50, 16);
    const stageStart = [0, 2200, 4300][stage.index];
    const stageEnd = [2200, 4300, FINISH_X][stage.index];
    roundedBar(ctx, bx + 17, 60, 267, 14, (turkey.x - stageStart) / (stageEnd - stageStart));
    label(ctx, farmerReadout(state.farmer), bx + 17, 88, 12);
    label(ctx, `DASH ${Math.round(turkey.stamina)}%`, bx + 17, 107, 13);
    roundedBar(ctx, bx + 105, 94, 179, 15, turkey.stamina / 100, '#d77a35');
    muteButton = { x: width - 105, y: 202, width: 66, height: 38 };
    roundBox(ctx, muteButton.x, muteButton.y, muteButton.width, muteButton.height, '#f2d39c');
    label(ctx, muted ? '♪ OFF' : '♪ ON', muteButton.x + muteButton.width / 2, muteButton.y + 25, 14, 'center');
  }

  if (showDepth && state.combo.remaining > 0) {
    const x = compact ? 14 : 175;
    const y = compact ? 202 : 94;
    roundBox(ctx, x, y, 112, 39, '#f6c04d');
    label(ctx, `COMBO x${state.combo.multiplier}`, x + 56, y + 23, 14, 'center');
    ctx.fillStyle = '#b8833c'; ctx.fillRect(x + 9, y + 30, 94, 3);
    ctx.fillStyle = '#fff4d8'; ctx.fillRect(x + 9, y + 30, 94 * state.combo.remaining / COMBO_WINDOW, 3);
  }
  if (showDepth && state.score >= DECOY_COST && !state.decoy.active) {
    const y = compact ? 247 : 145;
    roundBox(ctx, compact ? 14 : 25, y, 103, 26, '#f2d39c');
    label(ctx, 'E: DECOY', compact ? 65 : 76, y + 18, 12, 'center');
  }
  if (turkey.hidden) {
    roundBox(ctx, width / 2 - 86, compact && showDepth ? 284 : compact ? 210 : 164, 172, 43, '#59693d');
    label(ctx, 'HIDDEN', width / 2, compact && showDepth ? 313 : compact ? 239 : 193, 23, 'center', '#fff4d8');
  }

  return muteButton;
}

function roundedBar(ctx, x, y, w, h, ratio, fill = '#e5ae42') {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fillStyle = '#dfc596'; ctx.fill();
  if (clamped <= 0) return;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamped), h, h / 2); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.stroke();
}
