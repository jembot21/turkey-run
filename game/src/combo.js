// Fast corn routes trade safety for score. All times use the fixed game clock.
export const COMBO_WINDOW = 2.5;
const MULTIPLIERS = [1, 2, 3, 5];
export function createCombo() {
  return { chain: 0, multiplier: 1, remaining: 0, reachedFive: false, popups: [] };
}
export function endCombo(combo) {
  combo.chain = 0;
  combo.multiplier = 1;
  combo.remaining = 0;
}
export function tickCombo(combo, dt) {
  combo.remaining = Math.max(0, combo.remaining - dt);
  if (combo.remaining === 0) endCombo(combo);
  for (const popup of combo.popups) { popup.time -= dt; popup.y -= 28 * dt; }
  combo.popups = combo.popups.filter((popup) => popup.time > 0);
}
export function collectCorn(combo, item) {
  combo.chain = combo.remaining > 0 ? Math.min(4, combo.chain + 1) : 1;
  combo.multiplier = MULTIPLIERS[combo.chain - 1];
  combo.remaining = COMBO_WINDOW;
  if (combo.multiplier === 5) combo.reachedFive = true;
  const points = (item.golden ? 50 : 10) * combo.multiplier;
  combo.popups.push({ x: item.x + 12, y: item.y - 12, time: 0.95, text: `+${points} x${combo.multiplier}` });
  return points;
}
