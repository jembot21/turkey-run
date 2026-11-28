export function createFeedback() {
  return {
    spotted: 0,
    redFlash: 0,
    knockback: 0,
    shake: { time: 0, duration: 0, strength: 0 },
    nearMiss: null,
    celebration: 0,
  };
}

export function tickFeedback(feedback, dt) {
  feedback.spotted = Math.max(0, feedback.spotted - dt);
  feedback.redFlash = Math.max(0, feedback.redFlash - dt);
  feedback.knockback = Math.max(0, feedback.knockback - dt);
  feedback.celebration = Math.max(0, feedback.celebration - dt);
  if (feedback.nearMiss) {
    feedback.nearMiss.time = Math.max(0, feedback.nearMiss.time - dt);
    if (feedback.nearMiss.time === 0) feedback.nearMiss = null;
  }
  feedback.shake.time = Math.max(0, feedback.shake.time - dt);
}

export function signalSpotted(feedback) {
  feedback.spotted = 0.68;
}

export function signalHit(feedback) {
  feedback.redFlash = 0.28;
  feedback.knockback = 0.26;
  feedback.shake = { time: 0.26, duration: 0.26, strength: 8 };
}

export function signalNearMiss(feedback, x, y) {
  feedback.nearMiss = { time: 0.42, x, y };
}

export function signalCapture(feedback) {
  feedback.shake = { time: 0.34, duration: 0.34, strength: 14 };
}

export function signalEscape(feedback) {
  feedback.celebration = 1.35;
}

export function feedbackShake(feedback) {
  const shake = feedback?.shake;
  if (!shake || shake.time <= 0 || shake.duration <= 0) return { x: 0, y: 0 };
  const age = shake.duration - shake.time;
  const fade = shake.time / shake.duration;
  return {
    x: Math.sin(age * 78) * shake.strength * fade,
    y: Math.cos(age * 91 + 0.7) * shake.strength * 0.48 * fade,
  };
}
