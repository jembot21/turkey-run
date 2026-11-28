// A single corn purchase overrides every chase/attack decision until chopped apart.
export const DECOY_COST = 15;
export const CHOP_DURATION = 1.6;
export function createDecoySystem() { return { active: null, straw: [] }; }
export function dropDecoy(state, emit) {
  if (state.score < DECOY_COST || state.decoy.active) return false;
  state.score -= DECOY_COST;
  state.decoy.active = { x: state.turkey.x, y: state.turkey.y + state.turkey.height, hacking: false, remaining: CHOP_DURATION, chopClock: 0 };
  state.farmer.windup = 0;
  state.farmer.lungeTime = 0;
  state.farmer.alert = 0;
  state.farmerSpeech = null;
  state.knives.length = 0;
  emit('decoyDrop');
  return true;
}
export function burstStraw(system, decoy) {
  for (let i = 0; i < 12; i++) {
    const angle = -Math.PI + i * Math.PI / 11;
    system.straw.push({ x: decoy.x + 24, y: decoy.y - 56, vx: Math.cos(angle) * (80 + i % 3 * 30), vy: Math.sin(angle) * 155 - 30, time: 0.65 });
  }
}
export function tickStraw(system, dt) {
  for (const p of system.straw) { p.time -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 360 * dt; }
  system.straw = system.straw.filter((p) => p.time > 0);
}
export function updateDecoy(state, dt, emit) {
  const decoy = state.decoy.active;
  if (!decoy) return false;
  const farmer = state.farmer;
  farmer.wasVisible = false;
  farmer.windup = 0;
  farmer.mode = decoy.hacking ? 'decoyChop' : 'decoyRun';
  const target = decoy.x - 76;
  if (!decoy.hacking) {
    const delta = target - farmer.x;
    const movement = Math.min(Math.abs(delta), 590 * dt);
    farmer.x += Math.sign(delta) * movement;
    farmer.runTime += dt;
    if (Math.abs(target - farmer.x) < 2) decoy.hacking = true;
  } else {
    farmer.speed = 0;
    farmer.mode = 'decoyChop';
    decoy.remaining = Math.max(0, decoy.remaining - dt);
    decoy.chopClock -= dt;
    if (decoy.chopClock <= 0) {
      decoy.chopClock += 0.32;
      burstStraw(state.decoy, decoy);
      emit('decoyChop');
    }
    if (decoy.remaining === 0) {
      burstStraw(state.decoy, decoy);
      state.decoy.active = null;
      farmer.mode = 'search';
      farmer.lastSeenX = decoy.x;
      farmer.searchTime = 0;
    }
  }
  return true;
}
