import { createInput, INPUT_CODES } from './input.js';
import { createWorld, VIEW_HEIGHT, FINISH_X, getStage } from './world.js';
import { drawEnd, drawTitle, drawWorld, drawPause, getEndButtonBounds } from './art.js';
import { drawHUD } from './hud.js';
import { createSound } from './sound.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.getElementById('status');
const input = createInput(canvas);
const sound = createSound();
const world = createWorld();
const state = world.state;
let screen = 'title';
let scale = 1;
let viewWidth = 1280;
let muteButton = null;
let accumulator = 0;
let last = performance.now();
let lastStage = 0;
let hiddenBefore = false;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(2, Math.max(1, devicePixelRatio || 1));
  scale = Math.max(0.1, rect.height / VIEW_HEIGHT);
  const w = Math.max(1, Math.round(rect.width * ratio));
  const h = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
  viewWidth = rect.width / scale;
  state.viewWidth = viewWidth;
  state.cameraX = Math.max(0, Math.min(FINISH_X - viewWidth, state.turkey.x - Math.min(350, viewWidth * 0.75)));
}
window.addEventListener('resize', resize);
resize();

function announce(text) { status.textContent = text; }

function startGame() {
  world.reset();
  screen = 'playing';
  accumulator = 0;
  lastStage = 0;
  hiddenBefore = false;
  input.clearPresses();
  announce('Farmyard. Run right, jump fences, hide behind hay and collect corn.');
}

function togglePause() {
  if (screen === 'playing') {
    screen = 'paused';
    accumulator = 0;
    announce('Paused. Press P or Escape to continue.');
  } else if (screen === 'paused') {
    screen = 'playing';
    last = performance.now();
    announce('Back in the chase.');
  }
}

function controls() {
  return {
    direction: input.direction(),
    duckHeld: input.held(INPUT_CODES.DUCK),
    jumpPressed: input.takePress(INPUT_CODES.JUMP),
    dashPressed: input.takePress(INPUT_CODES.DASH),
    decoyPressed: input.takePress(INPUT_CODES.DECOY),
  };
}

function inEndButton(x, y) {
  const button = getEndButtonBounds(viewWidth);
  return x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height;
}

function clicks() {
  for (const click of input.takeClicks()) {
    const x = click.x / scale;
    const y = click.y / scale;
    if (screen === 'title') startGame();
    else if ((screen === 'over' || screen === 'escaped') && inEndButton(x, y)) startGame();
    else if (screen === 'playing' && muteButton
      && x >= muteButton.x && x <= muteButton.x + muteButton.width
      && y >= muteButton.y && y <= muteButton.y + muteButton.height) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
  }
}

function draw() {
  const ratio = Math.min(2, Math.max(1, devicePixelRatio || 1));
  ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
  if (screen === 'title') drawTitle(ctx, state, viewWidth);
  else if (screen === 'over') drawEnd(ctx, state, viewWidth, false);
  else if (screen === 'escaped') drawEnd(ctx, state, viewWidth, true, { endShot: shot === 'end' });
  else {
    drawWorld(ctx, state, viewWidth, {
      hidePeek: shot === 'hide',
      poults: shot !== 'hide',
      followersOnly: shot === 'play',
    });
    muteButton = drawHUD(ctx, state, viewWidth, sound.isMuted(), { showPoultCounter: shot !== 'hide', showDepth: shot !== 'hide' });
    if (screen === 'paused') drawPause(ctx, viewWidth);
  }
  window.__gameSnapshot = {
    screen,
    score: state.score,
    lives: state.lives,
    distance: Math.floor(state.turkey.x / 50),
    stage: getStage(state.turkey.x).name,
    escaped: state.escaped,
    combo: { multiplier: state.combo.multiplier, remaining: state.combo.remaining, reachedFive: state.combo.reachedFive },
    decoyActive: Boolean(state.decoy.active),
    hitsTaken: state.hitsTaken,
    poults: state.poults.filter((poult) => poult.status === 'following').length,
  };
}

function drainSoundEvents() {
  for (const name of world.takeSoundEvents()) sound.play(name);
}

function resolveRunEnd() {
  if (state.gameOver) {
    screen = 'over';
    announce('Caught. Press R or use Run Again to restart.');
  } else if (state.escaped) {
    screen = 'escaped';
    announce('Escaped to the forest!');
  }
}

function frame(now) {
  const elapsed = Math.min(Math.max(0, (now - last) / 1000), 0.25);
  if (screen === 'playing') {
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - elapsed);
      accumulator = 0;
      if (state.hitStop === 0) {
        world.releaseHitStop();
        resolveRunEnd();
      }
    } else {
      accumulator += elapsed;
      while (accumulator >= STEP && screen === 'playing') {
        world.step(STEP, controls());
        drainSoundEvents();
        sound.update(STEP);
        accumulator -= STEP;
        const stage = getStage(state.turkey.x).index;
        if (stage !== lastStage) {
          lastStage = stage;
          announce(`${getStage(state.turkey.x).name}. ${stage === 2 ? 'Look for a glow before every oven flame.' : 'Keep running to the forest gate.'}`);
        }
        if (state.turkey.hidden && !hiddenBefore) announce('HIDDEN. The farmer lost your trail.');
        if (!state.turkey.hidden && hiddenBefore) announce('Out of hiding. The farmer sees you again.');
        hiddenBefore = state.turkey.hidden;
        if (state.hitStop > 0) {
          accumulator = 0;
          break;
        }
        resolveRunEnd();
      }
    }
  } else {
    accumulator = 0;
    world.updateEffects(elapsed);
  }
  last = now;
  draw();
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'end') {
  world.setupEndShot();
  state.viewWidth = viewWidth;
  screen = 'escaped';
  draw();
  draw();
  window.__shotState = {
    screen, escaped: state.escaped, score: state.score,
    poults: state.poults.filter((poult) => poult.status === 'following').length,
  };
  window.__shotReady = true;
} else if (shot === 'play' || shot === 'hide' || shot === 'start' || shot === 'title') {
  if (shot === 'play') {
    world.setupShot();
    state.viewWidth = viewWidth;
    state.cameraX = Math.max(0, Math.min(FINISH_X - viewWidth, state.turkey.x - 470));
    screen = 'playing';
  } else if (shot === 'hide') {
    world.setupHideShot();
    state.viewWidth = viewWidth;
    state.cameraX = Math.max(0, Math.min(FINISH_X - viewWidth, state.turkey.x - Math.min(850, viewWidth * 0.78)));
    screen = 'playing';
  }
  let painted = 0;
  function paintShot() {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else {
      window.__shotState = {
        screen, escaped: state.escaped, score: state.score,
        poults: state.poults.filter((poult) => poult.status === 'following').length,
      };
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintShot);
} else requestAnimationFrame(frame);

window.addEventListener('keydown', (event) => {
  sound.unlock();
  if (event.code === 'KeyM' && !event.repeat) {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
    return;
  }
  if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
    if (screen === 'playing' || screen === 'paused') {
      event.preventDefault();
      togglePause();
      return;
    }
  }
  if (['Enter', 'Space', 'KeyR'].includes(event.code) && ['title', 'over', 'escaped'].includes(screen)) {
    if (event.code === 'KeyR' && screen === 'title') return;
    event.preventDefault();
    startGame();
  }
});
window.addEventListener('pointerdown', () => sound.unlock());
window.addEventListener('pointerdown', clicks);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    accumulator = 0;
    last = performance.now();
  }
});
