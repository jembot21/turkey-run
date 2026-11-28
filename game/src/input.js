const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight']);
const DECOY = new Set(['KeyE']);
const CONTROL_CODES = new Set([...LEFT, ...RIGHT, ...JUMP, ...DUCK, ...DASH, ...DECOY, 'Enter']);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  function onKeyDown(event) {
    if (!CONTROL_CODES.has(event.code)) return;
    event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) { held.delete(event.code); }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
    canvas.setPointerCapture?.(event.pointerId);
  });

  return {
    held(codeSet) { return [...codeSet].some((code) => held.has(code)); },
    direction() { return Number(this.held(RIGHT)) - Number(this.held(LEFT)); },
    takePress(codeSet) {
      const found = [...codeSet].some((code) => pressed.has(code));
      if (found) for (const code of codeSet) pressed.delete(code);
      return found;
    },
    takeClicks() { return clicks.splice(0); },
    clearPresses() { pressed.clear(); },
  };
}

export const INPUT_CODES = { JUMP, DASH, DUCK, DECOY };
