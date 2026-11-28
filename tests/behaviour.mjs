import assert from 'node:assert/strict';
import { createWorld, FINISH_X } from '../game/src/world.js';
function settleHit(world) {
  if (world.state.hitStop > 0) {
    world.state.hitStop = 0;
    world.releaseHitStop();
  }
}
const course = createWorld();
assert.equal(course.course.poults.length, 6);
assert.deepEqual([0, 1, 2].map((stage) => course.course.poults.filter((p) => p.stage === stage).length), [2, 2, 2]);
let cornScore = 0, chain = 0, lastCornTime = -Infinity;
for (let frame = 0; frame < 2400 && !course.state.escaped && !course.state.gameOver; frame += 1) {
  settleHit(course);
  const t = course.state.turkey;
  const fence = course.course.fences.filter((f) => f.x + f.width >= t.x).sort((a, b) => a.x - b.x)[0];
  const flame = course.course.flames.filter((f) => f.x + f.width >= t.x).sort((a, b) => a.x - b.x)[0];
  const fenceGap = fence ? fence.x - (t.x + t.width) : Infinity;
  const flameGap = flame ? flame.x - (t.x + t.width) : Infinity;
  const jumpPressed = t.grounded && ((fenceGap > 0 && fenceGap < 110) || (flameGap > 0 && flameGap < 145));
  const before = new Set(course.course.corn.filter((item) => item.collected));
  course.step(1 / 60, { direction: 1, duckHeld: false, jumpPressed, dashPressed: false });
  for (const item of course.course.corn.filter((item) => item.collected && !before.has(item))) {
    chain = course.state.time - lastCornTime < 2.5 ? Math.min(4, chain + 1) : 1;
    lastCornTime = course.state.time;
    cornScore += (item.golden ? 50 : 10) * [1, 2, 3, 5][chain - 1];
  }
  if (course.state.hitFeedbackPending) { chain = 0; lastCornTime = -Infinity; }
}
assert.equal(course.state.escaped, true, `scripted course stopped at x=${course.state.turkey.x}`);
assert.equal(course.state.turkey.x, FINISH_X);
assert.ok(course.course.poults.every((p) => p.status !== 'waiting'), 'the scripted route should encounter chicks across all stages');
assert.equal(course.state.poultsAwarded, true);
assert.equal(course.state.score, cornScore + course.state.poultsSaved * 100);

const hitWorld = createWorld();
hitWorld.setupShot();
hitWorld.state.farmer.x = hitWorld.state.turkey.x - hitWorld.state.farmer.width + 1;
hitWorld.step(1 / 60, { direction: 0, duckHeld: false, jumpPressed: false, dashPressed: false });
assert.equal(hitWorld.state.poults.filter((p) => p.status === 'following').length, 2);
const panicking = hitWorld.state.poults.find((p) => p.status === 'lost');
assert.ok(panicking.x > hitWorld.state.cameraX && panicking.x < hitWorld.state.cameraX + hitWorld.state.viewWidth, 'panicked poult should remain on-screen briefly');
settleHit(hitWorld);
for (let frame = 0; frame < 40; frame += 1) hitWorld.step(1 / 60, { direction: 0, duckHeld: false, jumpPressed: false, dashPressed: false });
assert.equal(panicking.status, 'gone', 'lost poult should run off-screen');

const stillWorld = createWorld();
for (let frame = 0; frame < 2400 && !stillWorld.state.gameOver; frame += 1) {
  settleHit(stillWorld);
  stillWorld.step(1 / 60, { direction: -1, duckHeld: false, jumpPressed: false, dashPressed: false });
}
assert.equal(stillWorld.state.gameOver, true, 'stationary turkey should be caught');

const hideWorld = createWorld();
hideWorld.state.turkey.x = 1515;
hideWorld.state.farmer.x = 1370;
hideWorld.state.farmer.wasVisible = true;
hideWorld.step(1 / 60, { direction: -1, duckHeld: true, jumpPressed: false, dashPressed: false });
assert.equal(hideWorld.state.turkey.hidden, true);
assert.ok(['search', 'look', 'fallback'].includes(hideWorld.state.farmer.mode));

const shots = createWorld();
shots.setupShot();
assert.equal(shots.state.poults.filter((p) => p.status === 'following').length, 3);
shots.setupEndShot();
assert.equal(shots.state.poultsSaved, 4);
assert.equal(shots.state.score, 630);
shots.reset();
assert.equal(shots.state.poults.filter((p) => p.status === 'following').length, 0);
console.log(JSON.stringify({ course: 'escaped', rescuedDuringScript: 6, savedAtGate: course.state.poultsSaved, finalScore: course.state.score, hit: 'lost last poult off-screen', stationary: 'caught', hiding: hideWorld.state.farmer.mode, playShotPoults: 3, endShot: { saved: 4, score: 630 }, reset: 'clears convoy' }, null, 2));

// Combo thresholds, golden value/refill, timeout and real hit/reset paths.
const { createCombo, collectCorn, tickCombo } = await import('../game/src/combo.js');
const combo = createCombo();
const item = { x: 0, y: 0 };
assert.deepEqual([0, 1, 2, 3, 4].map(() => collectCorn(combo, item)), [10, 20, 30, 50, 50]);
assert.equal(combo.reachedFive, true);
tickCombo(combo, 2.4);
assert.equal(collectCorn(combo, { ...item, golden: true }), 250);
assert.equal(combo.remaining, 2.5);
tickCombo(combo, 2.5);
assert.equal(combo.remaining, 0);
assert.equal(collectCorn(combo, item), 10);
assert.equal(combo.reachedFive, true);
assert.equal(hitWorld.state.combo.remaining, 0);
assert.equal(hitWorld.state.hitsTaken, 1);
assert.equal(shots.state.combo.reachedFive, false);
assert.equal(shots.state.hitsTaken, 0);
assert.deepEqual([0, 1, 2].map((stage) => course.course.corn.filter((c) => c.golden && (c.x < 2200 ? 0 : c.x < 4300 ? 1 : 2) === stage).length), [2, 2, 2]);
const decoyWorld = createWorld();
const idle = { direction: -1, duckHeld: false, jumpPressed: false, dashPressed: false };
decoyWorld.state.score = 14;
decoyWorld.step(1 / 60, { ...idle, decoyPressed: true });
assert.equal(decoyWorld.state.decoy.active, null);
assert.equal(decoyWorld.state.score, 14);
decoyWorld.state.score = 40;
decoyWorld.step(1 / 60, { ...idle, decoyPressed: true });
assert.equal(decoyWorld.state.score, 25);
const firstDecoy = decoyWorld.state.decoy.active;
decoyWorld.step(1 / 60, { ...idle, decoyPressed: true });
assert.equal(decoyWorld.state.score, 25);
assert.equal(decoyWorld.state.decoy.active, firstDecoy);
let hackFrames = 0, reachedHack = false;
for (let frame = 0; frame < 300 && decoyWorld.state.decoy.active; frame++) {
  // Visible Tom stands in Jed's reach throughout the hack; no contact hit is allowed.
  if (firstDecoy.hacking) { reachedHack = true; hackFrames++; decoyWorld.state.turkey.x = decoyWorld.state.farmer.x + 30; }
  decoyWorld.step(1 / 60, idle);
  assert.equal(decoyWorld.state.lives, 3);
}
assert.ok(reachedHack);
assert.ok(hackFrames >= 96 && hackFrames <= 97, `hack lasted ${hackFrames} frames`);
assert.equal(decoyWorld.state.decoy.active, null);
assert.equal(decoyWorld.state.farmer.mode, 'search');
assert.ok(decoyWorld.takeSoundEvents().filter((s) => s === 'decoyChop').length >= 5);
assert.ok(decoyWorld.state.decoy.straw.length > 0);
decoyWorld.reset();
assert.equal(decoyWorld.state.decoy.active, null);
assert.equal(decoyWorld.state.decoy.straw.length, 0);
console.log('S12: combo cap/golden/refill/expiry/hit/reset, 6 golden ears, decoy cost/single-target/96-frame immunity/search/reset: PASS');
