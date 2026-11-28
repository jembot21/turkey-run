import { createCombo, tickCombo, collectCorn, endCombo } from './combo.js';
import { createDecoySystem, dropDecoy, updateDecoy, tickStraw, burstStraw } from './decoy.js';
import { createTurkey, GROUND_Y, TURKEY_HEIGHT, TURKEY_WIDTH, updateTurkey } from './turkey.js';
import {
  createFeedback,
  signalCapture,
  signalEscape,
  signalHit,
  signalNearMiss,
  signalSpotted,
  tickFeedback,
} from './feedback.js';

export const VIEW_HEIGHT = 720;
export const FARM_END = 2200;
export const BARN_END = 4300;
export const KITCHEN_END = 6500;
export const FINISH_X = 6760;
export const STAGE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];

function makeCourse() {
  const platforms = [];
  const fences = [];
  const covers = [];
  const mud = [];
  const corn = [];
  const scenery = [];
  const flames = [];
  const poults = [];
  const platform = (x, width, height = 46) => platforms.push({ x, width, height, top: GROUND_Y - height });
  const fence = (x, width = 82) => fences.push({ x, width, height: 47 });
  const cover = (x, kind = 'hay') => covers.push({ x, width: kind === 'barrel' ? 66 : 92, height: kind === 'barrel' ? 64 : 59, kind });
  const mudPatch = (x, width = 142) => mud.push({ x, width });
  const cornRow = (positions, lift = 80) => positions.forEach((x, i) => corn.push({
    x,
    y: GROUND_Y - lift - (i % 2) * 31,
    width: 25,
    height: 29,
    collected: false,
  }));
  const poult = (stage, x) => poults.push({
    id: poults.length,
    stage,
    homeX: x,
    x,
    y: GROUND_Y,
    runTime: 0,
    status: 'waiting',
    panicTime: 0,
  });

  // Farmyard: long sightlines, split-rail fences, hay cover and the first soft mud runs.
  for (const x of [520, 1010, 1580, 1960]) fence(x);
  for (const x of [720, 1300, 1790]) platform(x, 72, 48);
  for (const [x, kind] of [[375, 'hay'], [895, 'barrel'], [1460, 'hay'], [1870, 'hay']]) cover(x, kind);
  mudPatch(635, 180); mudPatch(1170, 160); mudPatch(1715, 150);
  cornRow([350, 420, 490, 700, 780, 940, 1070, 1140, 1280, 1360, 1530, 1610, 1760, 1840, 1990, 2070]);
  for (const x of [110, 330, 860, 1200, 1660, 2050]) scenery.push({ x, kind: 'farm' });
  poult(0, 300); poult(0, 820);

  // Barn: feed sacks and crates make a higher, more deliberate rhythm of jumps and cover.
  for (const x of [2450, 2870, 3350, 3760, 4100]) fence(x, 74);
  platform(2660, 92, 72); platform(3140, 78, 54); platform(3620, 106, 82); platform(3980, 76, 48);
  cover(2530, 'barrel'); cover(3000, 'hay'); cover(3485, 'barrel'); cover(3890, 'hay');
  mudPatch(2780, 126); mudPatch(3245, 172); mudPatch(3830, 132);
  cornRow([2320, 2390, 2610, 2700, 2860, 2930, 3080, 3160, 3300, 3380, 3560, 3650, 3800, 3900, 4050, 4160], 111);
  for (const x of [2300, 2700, 3180, 3590, 4020]) scenery.push({ x, kind: 'barn' });
  poult(1, 2350); poult(1, 3120);

  // Kitchen: pantry boxes and cooler tiles lead to the open forest gate.
  for (const x of [4550, 4930, 5440, 5860, 6220]) fence(x, 74);
  platform(4740, 78, 55); platform(5230, 102, 88); platform(5670, 80, 58); platform(6100, 95, 76);
  cover(4630, 'hay'); cover(5090, 'barrel'); cover(5520, 'hay'); cover(6000, 'barrel');
  mudPatch(4830, 150); mudPatch(5360, 164); mudPatch(5790, 176);
  cornRow([4410, 4480, 4700, 4800, 4970, 5050, 5190, 5280, 5420, 5500, 5620, 5710, 5850, 5940, 6080, 6170, 6380, 6450], 106);
  for (const x of [4460, 4870, 5310, 5760, 6170, 6650]) scenery.push({ x, kind: 'kitchen' });
  for (const [i, x] of [4660, 5010, 5380, 5735, 6080, 6420].entries()) {
    flames.push({ x, width: 54, period: 4.7, warning: 1.15, duration: 0.82, offset: i * 0.79 + 0.35 });
  }
  poult(2, 4400); poult(2, 6330);

  for (const x of [780, 1760, 2700, 3800, 4800, 6080]) corn.find((item) => item.x === x).golden = true;
  return { platforms, fences, covers, mud, corn, scenery, flames, poults };
}

export function getFlamePhase(flame, time) {
  const phase = (time + flame.offset) % flame.period;
  if (phase < flame.duration) return 'flame';
  if (phase >= flame.period - flame.warning) return 'warning';
  return 'idle';
}

function makeFarmer() {
  return {
    x: 0,
    y: GROUND_Y - 88,
    width: 64,
    height: 88,
    runTime: 0,
    speed: 0,
    mode: 'chase',
    lastSeenX: 245,
    wasVisible: false,
    alert: 0,
    lungeTime: 0,
    lungeCooldown: 1.8,
    searchTime: 0,
    windup: 0,
    knifeCooldown: 2.4,
  };
}

export function createWorld() {
  const course = makeCourse();
  const turkey = createTurkey();
  const farmer = makeFarmer();
  const state = {
    turkey,
    farmer,
    score: 0,
    combo: createCombo(),
    decoy: createDecoySystem(),
    hitsTaken: 0,
    lives: 3,
    time: 0,
    cameraX: 0,
    viewWidth: 1280,
    bumpFlash: 0,
    caughtFlash: 0,
    hitKind: '',
    hitStop: 0,
    hitFeedbackPending: false,
    farmerSpeech: null,
    feedback: createFeedback(),
    stageIntro: null,
    knives: [],
    soundEvents: [],
    escaped: false,
    gameOver: false,
    poults: course.poults,
    poultsSaved: 0,
    poultsAwarded: false,
  };
  state.course = course;
  const world = { ...course, state, finishX: FINISH_X };
  world.emit = (name) => state.soundEvents.push(name);

  function moveToward(object, targetX, speed, dt) {
    const difference = targetX - object.x;
    const movement = Math.min(Math.abs(difference), speed * dt);
    object.x += Math.sign(difference) * movement;
  }

  function reset() {
    delete turkey.presentationScale;
    delete farmer.presentationScale;
    delete farmer.presentationThrow;
    Object.assign(turkey, createTurkey());
    turkey.x = 245;
    Object.assign(farmer, makeFarmer());
    state.score = 0;
    state.combo = createCombo();
    state.decoy = createDecoySystem();
    state.hitsTaken = 0;
    state.lives = 3;
    state.time = 0;
    state.cameraX = 0;
    state.bumpFlash = 0;
    state.caughtFlash = 0;
    state.hitKind = '';
    state.hitStop = 0;
    state.hitFeedbackPending = false;
    state.farmerSpeech = null;
    farmer.spotSpeechShown = false;
    state.feedback = createFeedback();
    state.stageIntro = null;
    state.knives.length = 0;
    state.soundEvents.length = 0;
    state.escaped = false;
    state.gameOver = false;
    for (const item of course.corn) item.collected = false;
    for (const poult of course.poults) {
      poult.x = poult.homeX;
      poult.y = GROUND_Y;
      poult.status = 'waiting';
      poult.runTime = 0;
      poult.panicTime = 0;
    }
    state.poultsSaved = 0;
    state.poultsAwarded = false;
    for (const flame of course.flames) delete flame.nearMissCycle;
  }

  function setupShot() {
    reset();
    turkey.x = 3360;
    turkey.stamina = 76;
    turkey.dashTime = 0.24;
    turkey.speed = 980;
    turkey.runTime = 4.2;
    turkey.shapeX = 1.045;
    turkey.shapeY = 0.96;
    farmer.x = 3040;
    farmer.runTime = 3.5;
    farmer.lastSeenX = turkey.x;
    farmer.speed = 420;
    farmer.wasVisible = true;
    farmer.alert = 0.68;
    farmer.mode = 'chase';
    farmer.spotSpeechShown = true;
    state.score = 90;
    state.time = 1.74;
    state.cameraX = turkey.x - 470;
    farmer.presentationThrow = true;
    turkey.presentationScale = 2;
    farmer.presentationScale = 1.9;
    state.knives.push({ x: 3235, y: 432, startX: 3160, startY: 473,
      targetX: 3445, targetY: 602, time: 0.42, duration: 1, width: 35, height: 13, presentationScale: 1.9 });
    stagePoults(3, 140, 100);
    for (let i = 0; i < 3; i++) collectCorn(state.combo, { x: turkey.x + 40, y: 438 });
    state.combo.popups.splice(0, 2);
    state.combo.remaining = 1.5;
    course.corn.find((item) => item.x === 3380).collected = true;
  }

  function setupHideShot() {
    reset();
    turkey.x = 3505;
    turkey.y = GROUND_Y - 39;
    turkey.height = 39;
    turkey.grounded = true;
    turkey.ducking = true;
    turkey.hidden = true;
    turkey.stamina = 76;
    turkey.runTime = 2.3;
    farmer.x = 3040;
    farmer.mode = 'decoyChop';
    farmer.wasVisible = false;
    state.score = 40;
    state.time = 2.4;
    state.cameraX = turkey.x - 850;
    state.decoy.active = { x: 3116, y: GROUND_Y, hacking: true, remaining: 0.9, chopClock: 0.2 };
    burstStraw(state.decoy, state.decoy.active);
    tickStraw(state.decoy, 0.12);
  }

  function setupEndShot() {
    reset();
    turkey.x = FINISH_X;
    farmer.x = FINISH_X - 360;
    farmer.lastSeenX = turkey.x;
    farmer.runTime = 13.4;
    state.score = 230;
    state.lives = 2;
    state.hitsTaken = 1;
    state.combo.reachedFive = true;
    state.time = 48;
    state.cameraX = Math.max(0, FINISH_X - 690);
    state.escaped = true;
    stagePoults(4);
    awardPoults();
    signalEscape(state.feedback);
  }

  function followingPoults() {
    return course.poults.filter((poult) => poult.status === 'following');
  }

  function stagePoults(count, back = 110, spacing = 112) {
    for (const poult of course.poults) poult.status = 'waiting';
    course.poults.slice(0, count).forEach((poult, index) => {
      poult.status = 'following';
      poult.x = turkey.x - back - index * spacing;
      poult.y = GROUND_Y;
    });
  }

  function awardPoults() {
    if (state.poultsAwarded) return;
    state.poultsSaved = followingPoults().length;
    state.score += state.poultsSaved * 100;
    state.poultsAwarded = true;
  }

  function rescuePoult(poult) {
    const index = followingPoults().length;
    poult.status = 'following';
    poult.x = turkey.x - 110 - index * 112;
    poult.y = GROUND_Y;
    world.emit('poult');
  }

  function updatePoults(dt) {
    const followers = followingPoults();
    followers.forEach((poult, index) => {
      const targetX = turkey.x - 110 - index * 112;
      poult.x += (targetX - poult.x) * Math.min(1, dt * 9);
      poult.y = GROUND_Y - Math.abs(Math.sin(state.time * 12 - index * 0.9)) * 10;
      poult.runTime += dt * (0.8 + Math.abs(turkey.speed) / 180);
    });

    for (const poult of course.poults) {
      if (poult.status === 'waiting') {
        const hitX = turkey.x + turkey.width > poult.homeX - 15 && turkey.x < poult.homeX + 15;
        const hitY = turkey.y + turkey.height > GROUND_Y - 30;
        if (hitX && hitY) rescuePoult(poult);
      } else if (poult.status === 'lost') {
        poult.x -= 390 * dt;
        poult.y = GROUND_Y - Math.abs(Math.sin(poult.runTime * 17)) * 8;
        poult.runTime += dt;
        poult.panicTime = Math.max(0, poult.panicTime - dt);
        if (poult.x < state.cameraX - 90) poult.status = 'gone';
      }
    }
  }

  function loseLastPoult() {
    const last = followingPoults().at(-1);
    if (!last) return null;
    last.status = 'lost';
    last.panicTime = 0.7;
    last.runTime = 0;
    return last;
  }

  function updateFarmer(dt) {
    const stage = getStage(turkey.x).index;
    const chaseSpeeds = [420, 510, 590];
    const searchSpeeds = [320, 370, 420];
    const lungeSpeeds = [660, 735, 810];
    const lungeCooldowns = [2.1, 1.7, 1.4];
    const distance = turkey.x - (farmer.x + farmer.width);
    const visible = !turkey.hidden;
    farmer.alert = Math.max(0, farmer.alert - dt);
    farmer.lungeCooldown = Math.max(0, farmer.lungeCooldown - dt);
    farmer.knifeCooldown = Math.max(0, farmer.knifeCooldown - dt);

    if (visible) {
      if (!farmer.wasVisible) {
        farmer.alert = 0.68;
        signalSpotted(state.feedback);
        world.emit('spotted');
        if (!farmer.spotSpeechShown) {
          state.farmerSpeech = { text: 'There you are, Tom!', time: 1.7 };
          farmer.spotSpeechShown = true;
        }
      }
      farmer.lastSeenX = turkey.x;
      farmer.wasVisible = true;
      farmer.searchTime = 0;
      if (farmer.mode === 'search' || farmer.mode === 'look' || farmer.mode === 'fallback') farmer.mode = 'chase';
      if (farmer.mode !== 'lunge' && distance < 238 && farmer.lungeCooldown === 0) {
        farmer.mode = 'lunge';
        farmer.lungeTime = 0.38;
        farmer.lungeCooldown = lungeCooldowns[stage];
      }
      if (farmer.mode === 'lunge') {
        farmer.lungeTime -= dt;
        moveToward(farmer, turkey.x - 58, lungeSpeeds[stage], dt);
        if (farmer.lungeTime <= 0) farmer.mode = 'chase';
      } else {
        farmer.speed = Math.min(chaseSpeeds[stage], farmer.speed + 520 * dt);
        moveToward(farmer, turkey.x - 58, farmer.speed, dt);
      }

      if (stage === 2) {
        if (farmer.windup === 0 && farmer.knifeCooldown === 0) {
          farmer.windup = 0.92;
          farmer.knifeCooldown = [5.1, 4.1, 3.25][stage];
        } else if (farmer.windup > 0) {
          farmer.windup = Math.max(0, farmer.windup - dt);
          if (farmer.windup === 0) {
            const startX = farmer.x + farmer.width + 9;
            const targetX = turkey.x + turkey.width / 2 + Math.max(110, turkey.speed * 0.48);
            const travelTime = Math.max(0.34, Math.min(0.92, (targetX - startX) / 760));
            state.knives.push({ x: startX, startX, y: GROUND_Y - 108, startY: GROUND_Y - 108,
              targetX, targetY: GROUND_Y - 43, time: 0, duration: travelTime, width: 35, height: 13 });
            world.emit('knife');
          }
        }
      } else farmer.windup = 0;
    } else {
      if (farmer.wasVisible) {
        farmer.mode = 'search';
        farmer.searchTime = 0;
        farmer.windup = 0;
      }
      farmer.wasVisible = false;
      if (farmer.mode === 'search') {
        moveToward(farmer, farmer.lastSeenX - 46, searchSpeeds[stage], dt);
        if (Math.abs(farmer.x - (farmer.lastSeenX - 46)) < 2) {
          farmer.mode = 'look';
          farmer.searchTime = 1.35;
        }
      } else if (farmer.mode === 'look') {
        farmer.searchTime -= dt;
        if (farmer.searchTime <= 0) farmer.mode = 'fallback';
      } else if (farmer.mode === 'fallback') {
        const fallbackX = Math.max(0, farmer.lastSeenX - 300);
        moveToward(farmer, fallbackX, searchSpeeds[stage] * 0.72, dt);
      }
    }
    farmer.runTime += dt * (farmer.mode === 'look' ? 0.35 : 1);
  }

  function hitTurkey(kind) {
    if (turkey.hidden || turkey.invincible > 0 || state.gameOver) return false;
    state.hitsTaken += 1;
    endCombo(state.combo);
    const panickingPoult = loseLastPoult();
    state.lives -= 1;
    state.hitKind = kind;
    state.hitStop = kind === 'stamina' ? 0.04 : 0.1;
    state.hitFeedbackPending = true;
    world.emit('hit');
    if (state.lives <= 0) {
      state.gameOver = true;
      state.farmerSpeech = { text: 'Gotcha, Tom!', time: 1.7 };
      world.emit('catch');
    } else {
      turkey.x = Math.min(FINISH_X - 80, Math.max(turkey.x, farmer.x + farmer.width) + 225);
      turkey.y = GROUND_Y - TURKEY_HEIGHT;
      turkey.height = TURKEY_HEIGHT;
      turkey.velocityY = 0;
      turkey.grounded = true;
      turkey.invincible = 1.8;
      turkey.dashTime = 0;
      turkey.hidden = false;
      if (panickingPoult) panickingPoult.x = turkey.x - 168;
      farmer.x = turkey.x - 285;
      farmer.mode = 'chase';
      farmer.lastSeenX = turkey.x;
      farmer.wasVisible = true;
      farmer.lungeTime = 0;
      state.knives.length = 0;
    }
    return true;
  }

  function updateKnives(dt) {
    for (let i = state.knives.length - 1; i >= 0; i -= 1) {
      const knife = state.knives[i];
      knife.time += dt;
      const t = Math.min(1, knife.time / knife.duration);
      // The knife crosses its warned arc from the thrower's side to the led target.
      knife.x = knife.startX + (knife.targetX - knife.startX) * t;
      knife.y = knife.startY + (knife.targetY - knife.startY) * t - 126 * 4 * t * (1 - t);
      const hitX = turkey.x + turkey.width > knife.x && turkey.x < knife.x + knife.width;
      const hitY = turkey.y + turkey.height > knife.y - knife.height / 2 && turkey.y < knife.y + knife.height / 2;
      if (hitX && hitY && turkey.invincible === 0 && !turkey.hidden) hitTurkey('knife');
      if (!turkey.hidden && !knife.nearMiss && knife.x > turkey.x + turkey.width && !(hitX && hitY)) {
        const gapX = Math.max(turkey.x - (knife.x + knife.width), knife.x - (turkey.x + turkey.width), 0);
        const gapY = Math.max(turkey.y - (knife.y + knife.height / 2), knife.y - knife.height / 2 - (turkey.y + turkey.height), 0);
        if (Math.hypot(gapX, gapY) <= 24) {
          knife.nearMiss = true;
          signalNearMiss(state.feedback, turkey.x + turkey.width / 2, turkey.y + 5);
        }
      }
      if (t >= 1) state.knives.splice(i, 1);
    }
  }

  function step(dt, controls) {
    if (state.escaped || state.gameOver) return;
    tickFeedback(state.feedback, dt);
    tickCombo(state.combo, dt);
    tickStraw(state.decoy, dt);
    if (state.farmerSpeech) {
      state.farmerSpeech.time = Math.max(0, state.farmerSpeech.time - dt);
      if (state.farmerSpeech.time === 0) state.farmerSpeech = null;
    }
    const oldStage = getStage(turkey.x).index;
    state.time += dt;
    state.bumpFlash = Math.max(0, state.bumpFlash - dt);
    state.caughtFlash = Math.max(0, state.caughtFlash - dt);
    if (state.stageIntro) {
      state.stageIntro.time -= dt;
      if (state.stageIntro.time <= 0) state.stageIntro = null;
    }
    const wasHidden = turkey.hidden;
    updateTurkey(turkey, dt, controls, world);
    updatePoults(dt);
    if (turkey.hidden && !wasHidden) state.farmerSpeech = { text: "Where'd that bird go?", time: 1.7 };
    const newStage = getStage(turkey.x).index;
    if (newStage !== oldStage && newStage > 0) {
      const tips = ['Jump the feed sacks and watch for the faster farmer.', 'Oven flames glow before they burst. Watch the farmer’s knife!'];
      state.stageIntro = { name: STAGE_NAMES[newStage], tip: tips[newStage - 1], time: 2.65 };
    }
    if (controls.decoyPressed) dropDecoy(state, world.emit);
    const distracted = updateDecoy(state, dt, world.emit);
    if (!distracted) updateFarmer(dt);
    updateKnives(dt);

    for (const item of course.corn) {
      if (item.collected) continue;
      const hitX = turkey.x + turkey.width > item.x && turkey.x < item.x + item.width;
      const hitY = turkey.y + turkey.height > item.y && turkey.y < item.y + item.height;
      if (hitX && hitY) {
        item.collected = true;
        state.score += collectCorn(state.combo, item);
        world.emit('corn');
      }
    }

    for (const flame of course.flames) {
      if (getFlamePhase(flame, state.time) !== 'flame') continue;
      const hitX = turkey.x + turkey.width > flame.x && turkey.x < flame.x + flame.width;
      const hitY = turkey.y + turkey.height > GROUND_Y - 108;
      if (hitX && hitY && hitTurkey('flame')) break;
      if (!turkey.hidden && !(hitX && hitY)) {
        const gapX = Math.max(flame.x - (turkey.x + turkey.width), turkey.x - (flame.x + flame.width), 0);
        const gapY = Math.max(0, GROUND_Y - 108 - (turkey.y + turkey.height));
        const cycle = Math.floor((state.time + flame.offset) / flame.period);
        if (gapX <= 24 && gapY <= 32 && flame.nearMissCycle !== cycle) {
          flame.nearMissCycle = cycle;
          signalNearMiss(state.feedback, turkey.x + turkey.width / 2, turkey.y + 8);
        }
      }
    }

    if (!distracted && !turkey.hidden && turkey.invincible === 0 && turkey.x - (farmer.x + farmer.width) < 6) hitTurkey('farmer');

    if (turkey.x >= FINISH_X && !state.gameOver) {
      state.escaped = true;
      awardPoults();
      signalEscape(state.feedback);
      world.emit('escape');
    }
    state.cameraX = Math.max(0, Math.min(FINISH_X - state.viewWidth, turkey.x - Math.min(350, state.viewWidth * 0.75)));
  }

  reset();
  return { state, course, reset, setupShot, setupHideShot, setupEndShot, step,
    releaseHitStop() {
      if (!state.hitFeedbackPending) return;
      state.hitFeedbackPending = false;
      state.caughtFlash = 0.56;
      signalHit(state.feedback);
      if (state.gameOver) signalCapture(state.feedback);
    },
    updateEffects(dt) {
      tickFeedback(state.feedback, dt);
      state.caughtFlash = Math.max(0, state.caughtFlash - dt);
      if (state.farmerSpeech) {
        state.farmerSpeech.time = Math.max(0, state.farmerSpeech.time - dt);
        if (state.farmerSpeech.time === 0) state.farmerSpeech = null;
      }
    },
    takeSoundEvents() { return state.soundEvents.splice(0); } };
}

export function getStage(distance) {
  if (distance < FARM_END) return { index: 0, name: STAGE_NAMES[0], end: FARM_END };
  if (distance < BARN_END) return { index: 1, name: STAGE_NAMES[1], end: BARN_END };
  if (distance < KITCHEN_END) return { index: 2, name: STAGE_NAMES[2], end: KITCHEN_END };
  return { index: 2, name: STAGE_NAMES[2], end: FINISH_X };
}
