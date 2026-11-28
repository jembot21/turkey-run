// Execute the real renderers without serving or capturing images; record text/layout calls.
import assert from 'node:assert/strict';
import { createWorld } from '../game/src/world.js';
import { drawTitle, drawWorld, drawEnd, getEndButtonBounds } from '../game/src/art.js';
import { drawHUD } from '../game/src/hud.js';
let words = [], depth = 0;
const ctx = new Proxy({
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
  assert.equal(world.state.course.covers.find((c) => world.state.turkey.x >= c.x && world.state.turkey.x <= c.x + c.width).kind, 'barrel');
  assert.ok(world.state.decoy.active.hacking && world.state.decoy.straw.length > 0);
  drawWorld(ctx, world.state, width, { hidePeek: true, poults: false });
  drawHUD(ctx, world.state, width, false, { showPoultCounter: false, showDepth: false });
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
