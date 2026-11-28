// Execute the real renderers without serving or capturing images; record text/layout calls.
import assert from 'node:assert/strict';
import { createWorld, FINISH_X } from '../game/src/world.js';
import { drawTitle, drawWorld, drawEnd, getEndButtonBounds } from '../game/src/art.js';
import { drawHUD } from '../game/src/hud.js';
import { GROUND_Y } from '../game/src/turkey.js';
let words = [], depth = 0, shapes = [], translations = [];
const ctx = new Proxy({
  ellipse(...args) { shapes.push(args); },
  translate(...args) { translations.push(args); },
  measureText(text) { return { width: text.length * 8 }; },
  fillText(text) { words.push(String(text)); },
  save() { depth++; }, restore() { assert.ok(depth > 0, 'unbalanced canvas restore'); depth--; },
  createLinearGradient() { return { addColorStop() {} }; },
  createRadialGradient() { return { addColorStop() {} }; },
}, { get(target, key) { return key in target ? target[key] : () => {}; } });
const world = createWorld();
for (const width of [640, 760, 1280]) {
  words = []; world.reset(); drawTitle(ctx, world.state, width);
  for (const text of ['HIDE IN HAY & BARRELS', 'DASH PAST DANGER', 'COMBO CORN x5', 'DROP A DECOY', '3 STAGES TO THE GATE', 'RESCUE THE POULTS', 'E  DROP A DECOY (15 CORN)', 'CHAIN CORN FAST FOR COMBO x5']) assert.ok(words.includes(text), text);
  words = []; world.setupShot();
  drawWorld(ctx, world.state, width, { followersOnly: true }); drawHUD(ctx, world.state, width, false);
  assert.ok(words.includes('COMBO x3')); assert.ok(words.includes('+30 x3')); assert.ok(words.includes('POULTS 3/6'));
  assert.equal(world.state.combo.remaining / 2.5, 0.6);
  words = []; world.setupHideShot();
  world.state.cameraX = Math.max(0, Math.min(FINISH_X - width, world.state.turkey.x - Math.min(850, width * 0.78)));
  assert.equal(world.state.course.covers.find((c) => world.state.turkey.x >= c.x && world.state.turkey.x <= c.x + c.width).kind, 'barrel');
  assert.ok(world.state.decoy.active.hacking && world.state.decoy.straw.length > 0);
  shapes = []; translations = [];
  drawWorld(ctx, world.state, width, { hidePeek: true, poults: false });
  const cover = world.state.course.covers.find((c) => c.kind === 'barrel' && c.x === 3485);
  const rimTop = GROUND_Y - cover.height - 2; // Upper edge of the barrel's outlined ellipse.
  const eye = shapes.find(([x, , rx, ry]) => x === cover.x + 57 && rx === 3.5 && ry === 4);
  assert.ok(eye && eye[1] + eye[3] + 1 < rimTop - 10, 'Tom eye must clear the barrel rim');
  assert.equal(translations.filter(([x, y]) => x === cover.x + 32 && y < rimTop - 6).length, 5, 'all five tail feathers rise above the rim');
  assert.ok(translations.some(([x, y]) => x === cover.x + cover.width - 4 && y <= rimTop + 6), 'one poult peeks beside Tom at rim height');
  assert.ok(eye[0] - world.state.cameraX > 0 && cover.x + cover.width + 20 - world.state.cameraX < width, 'peek and poult fit the hide camera');
  drawHUD(ctx, world.state, width, false, { showPoultCounter: false, showDepth: false });
  assert.ok(words.includes('JED: DECOY'));
  assert.ok(!words.some((s) => /COMBO|E: DECOY/.test(s)));
  for (const escaped of [false, true]) {
    words = []; world.setupEndShot(); drawEnd(ctx, world.state, width, escaped, { endShot: escaped });
    for (const text of ['POULT SAVER', 'COMBO KING', 'UNTOUCHED']) assert.ok(words.includes(text));
    assert.ok(world.state.combo.reachedFive && world.state.hitsTaken > 0);
    const button = getEndButtonBounds(width);
    assert.ok(button.y >= 480 && button.y + button.height <= 560);
  }
  assert.equal(depth, 0);
}
console.log('S12 staging: title/play/hide/escaped/caught render at 640/760/1280, exact labels, scene state, canvas stack and restart bounds: PASS (no images captured)');
