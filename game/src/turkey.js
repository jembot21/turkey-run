export const GROUND_Y = 620;
export const TURKEY_WIDTH = 70;
export const TURKEY_HEIGHT = 62;

export function createTurkey() {
  return {
    x: 180,
    y: GROUND_Y - TURKEY_HEIGHT,
    width: TURKEY_WIDTH,
    height: TURKEY_HEIGHT,
    velocityY: 0,
    grounded: true,
    ducking: false,
    hidden: false,
    stamina: 100,
    dashTime: 0,
    invincible: 0,
    jumpBuffer: 0,
    coyoteTime: 0,
    runTime: 0,
    speed: 0,
    shapeX: 1,
    shapeY: 1,
    shapeTimer: 0,
    shapeDuration: 0.16,
  };
}

function pulseShape(turkey, scaleX, scaleY, duration = 0.16) {
  turkey.shapeX = scaleX;
  turkey.shapeY = scaleY;
  turkey.shapeTimer = duration;
  turkey.shapeDuration = duration;
}

function overlapsX(left, right, obstacle) {
  return left < obstacle.x + obstacle.width && right > obstacle.x;
}

export function updateTurkey(turkey, dt, controls, world) {
  const wasGrounded = turkey.grounded;
  const previousVelocityY = turkey.velocityY;
  const previousBottom = turkey.y + turkey.height;
  turkey.shapeTimer = Math.max(0, turkey.shapeTimer - dt);
  if (turkey.shapeTimer === 0) {
    turkey.shapeX = 1;
    turkey.shapeY = 1;
  }
  turkey.invincible = Math.max(0, turkey.invincible - dt);
  turkey.dashTime = Math.max(0, turkey.dashTime - dt);
  turkey.jumpBuffer = controls.jumpPressed ? 0.16 : Math.max(0, turkey.jumpBuffer - dt);
  turkey.coyoteTime = turkey.grounded ? 0.12 : Math.max(0, turkey.coyoteTime - dt);
  turkey.ducking = controls.duckHeld && turkey.grounded;
  turkey.height = turkey.ducking ? 39 : TURKEY_HEIGHT;
  if (turkey.grounded) turkey.y = GROUND_Y - turkey.height;

  if (controls.dashPressed && turkey.stamina >= 28 && turkey.dashTime === 0) {
    turkey.stamina -= 28;
    turkey.dashTime = 0.34;
    pulseShape(turkey, 1.045, 0.96);
    world.emit('dash');
  }
  if (turkey.dashTime === 0) turkey.stamina = Math.min(100, turkey.stamina + 18 * dt);

  if (turkey.jumpBuffer > 0 && turkey.coyoteTime > 0 && !turkey.ducking) {
    turkey.velocityY = -610;
    turkey.grounded = false;
    turkey.coyoteTime = 0;
    turkey.jumpBuffer = 0;
    world.emit('jump');
  }

  const direction = controls.direction;
  let speed = 278 + direction * 300;
  const mud = world.mud.some((patch) => overlapsX(turkey.x, turkey.x + turkey.width, patch));
  if (mud) speed *= 0.58;
  if (turkey.dashTime > 0) speed *= 1.75;
  turkey.speed = speed;
  turkey.x = Math.max(0, Math.min(world.finishX, turkey.x + speed * dt));
  turkey.runTime += dt * (Math.abs(speed) / 230);

  turkey.velocityY += 1550 * dt;
  const velocityBeforeGravity = turkey.velocityY - 1550 * dt;
  if (velocityBeforeGravity < 0 && turkey.velocityY >= 0) pulseShape(turkey, 0.97, 1.04);
  turkey.y += turkey.velocityY * dt;
  turkey.grounded = false;

  for (const platform of world.platforms) {
    if (previousBottom <= platform.top + 3
      && turkey.y + turkey.height >= platform.top
      && overlapsX(turkey.x + 8, turkey.x + turkey.width - 7, platform)) {
      turkey.y = platform.top - turkey.height;
      turkey.velocityY = 0;
      turkey.grounded = true;
    }
  }
  if (turkey.y + turkey.height >= GROUND_Y) {
    turkey.y = GROUND_Y - turkey.height;
    turkey.velocityY = 0;
    turkey.grounded = true;
  }
  if (!wasGrounded && turkey.grounded && previousVelocityY > 100) pulseShape(turkey, 1.05, 0.95);

  let hiddenByCover = false;
  for (const cover of world.covers) {
    if (turkey.ducking && turkey.grounded && overlapsX(turkey.x + 13, turkey.x + turkey.width - 8, cover)) {
      hiddenByCover = true;
      break;
    }
  }
  turkey.hidden = hiddenByCover;

  if (turkey.grounded && !turkey.ducking && turkey.invincible === 0) {
    for (const fence of world.fences) {
      if (overlapsX(turkey.x + 13, turkey.x + turkey.width - 9, fence)) {
        turkey.x = speed >= 0 ? fence.x - turkey.width - 2 : fence.x + fence.width + 2;
        turkey.speed = speed * 0.18;
        world.bumpFlash = 0.24;
        break;
      }
    }
  }
}
