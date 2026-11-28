// GRAVY RUN — the loop, the states, the physics and the scoring.
// States: title → play ⇄ pause → caught | escaped, and back to play.
// The simulation advances in fixed 1/60 s steps whatever the display rate,
// so a run plays the same on a 60 Hz laptop and a 144 Hz monitor.

import { FIELD, STEP, TURKEY, LIVES, ESCAPE_DISTANCE, SCORE, BEST_KEY } from './config.js';
import { createInput, ACTION_JUMP, ACTION_SLIDE, ACTION_BRIBE, ACTION_HIDE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld, bribeFarmer, hideInHay, leaveHay, hasEscaped, farmerCaught, farmerGap, zoneAt } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.score === 'number' && typeof parsed.distance === 'number') return parsed;
    }
  } catch {
    /* a private window forgets the best; the game still plays */
  }
  return { score: 0, distance: 0 };
}

function saveBest(best) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    /* see above */
  }
}

function freshTurkey() {
  return {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    jumps: 0,
    sliding: false,
    slideTimer: 0,
    hidden: false,
    invulnerable: 0,
    pace: 0,
    runPhase: 0,
    flash: 0,
  };
}

const game = {
  state: 'title',
  stateTime: 0,
  seed: 7,
  world: createWorld(7),
  turkey: freshTurkey(),
  score: 0,
  lives: LIVES,
  best: loadBest(),
  message: '',
  messageTime: 0,
  endAt: 0,
};

function startRun(seed) {
  game.seed = seed ?? Math.floor(Math.random() * 100000);
  game.world = createWorld(game.seed);
  game.turkey = freshTurkey();
  game.score = 0;
  game.lives = LIVES;
  game.state = 'play';
  game.stateTime = 0;
  game.message = '';
  announce('Gravy Run. Run for the back door — 1000 metres to freedom.');
  audio.gobble();
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.stateTime = 0;
  game.endAt = game.world.time;
  const distance = Math.floor(game.world.distance);
  const score = Math.floor(game.score);
  if (score > game.best.score || distance > game.best.distance) {
    game.best = { score: Math.max(score, game.best.score), distance: Math.max(distance, game.best.distance) };
    saveBest(game.best);
  }
  if (escaped) {
    announce(`Freedom! You escaped with ${score} points over ${distance} metres. Press R to run again.`);
    audio.escapeJingle();
  } else {
    announce(`Caught! The farmer got you after ${distance} metres and ${score} points. Press R to run again.`);
    audio.caught();
  }
}

function announce(text) {
  statusLine.textContent = text;
}

function turkeyBox(turkey) {
  const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
  return { x: turkey.x + 6, y: turkey.y + (TURKEY.height - height), width: turkey.width - 12, height };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function hurtTurkey(reason) {
  const turkey = game.turkey;
  if (turkey.invulnerable > 0 || game.state !== 'play') return;
  game.lives -= 1;
  turkey.invulnerable = TURKEY.invulnerable;
  turkey.flash = 0.3;
  game.world.farmer.x += 90;
  game.message = reason;
  game.messageTime = 1.6;
  audio.hurt();
  if (game.lives <= 0) endRun(false);
}

function stepPlay(dt) {
  const turkey = game.turkey;
  const world = game.world;
  turkey.pace = input.pace();
  const actions = input.takeActions();

  if (actions & ACTION_PAUSE) {
    game.state = 'pause';
    game.stateTime = 0;
    announce('Paused. Press P to keep running.');
    return;
  }
  if (actions & ACTION_RESTART) {
    startRun();
    return;
  }
  if (actions & ACTION_MUTE) audio.toggleMute();

  if (turkey.hidden) {
    if (actions & (ACTION_JUMP | ACTION_HIDE | ACTION_CONFIRM)) {
      leaveHay(turkey);
      audio.gobble();
    }
    updateWorld(world, dt, turkey);
    drainEvents();
    return;
  }

  if (actions & ACTION_JUMP) {
    if (turkey.y >= FIELD.groundY - TURKEY.height - 0.5 && turkey.vy === 0) {
      turkey.vy = -TURKEY.jumpSpeed;
      turkey.jumps = 1;
      audio.jump();
    } else if (turkey.jumps < 2) {
      turkey.vy = -TURKEY.doubleJumpSpeed;
      turkey.jumps = 2;
      audio.jump();
    }
  }
  if (actions & ACTION_SLIDE) {
    if (turkey.y >= FIELD.groundY - TURKEY.height - 0.5) {
      turkey.sliding = true;
      turkey.slideTimer = TURKEY.slideTime;
      audio.slide();
    }
  }
  if (actions & ACTION_BRIBE) {
    if (bribeFarmer(world)) {
      game.message = 'CORN BRIBE! The farmer stops to peck.';
      game.messageTime = 1.4;
      audio.cluck();
    } else if (world.corn < SCORE.bribeCost) {
      game.message = 'No corn left — grab a cob first!';
      game.messageTime = 1.2;
    }
  }
  if (actions & ACTION_HIDE) {
    if (hideInHay(world, turkey)) {
      game.message = 'Hidden in the hay…';
      game.messageTime = 1.4;
      audio.gobble();
    }
  }

  // Gravity and the ground.
  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= FIELD.groundY - TURKEY.height) {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.jumps = 0;
  }
  if (turkey.sliding) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) turkey.sliding = false;
  }
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.flash > 0) turkey.flash -= dt;
  turkey.runPhase += dt * (turkey.y >= FIELD.groundY - TURKEY.height - 0.5 ? 11 : 4);

  updateWorld(world, dt, turkey);
  game.score += (world.speed * dt * SCORE.perMetre) / 12;
  drainEvents();

  // Pickups.
  const box = turkeyBox(turkey);
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const bobY = pickup.y + Math.sin(pickup.bob) * 5;
    if (overlaps(box, { x: pickup.x, y: bobY, width: pickup.size, height: pickup.size })) {
      pickup.taken = true;
      audio.pickup();
      if (pickup.kind === 'corn') {
        world.corn += 1;
        game.score += 10;
        game.message = 'Corn! +10 — one more for the bribe pouch.';
      } else if (pickup.kind === 'drumstick') {
        game.score += 50;
        game.message = 'Drumstick! +50 — dinner, dodged.';
      } else {
        if (game.lives < LIVES) {
          game.lives += 1;
          game.message = 'Pumpkin pie! +1 life.';
        } else {
          game.score += 25;
          game.message = 'Pumpkin pie! +25.';
        }
      }
      game.messageTime = 1.4;
    }
  }

  // Hazards.
  if (turkey.invulnerable <= 0) {
    for (const obstacle of world.obstacles) {
      let hit = false;
      let reason = '';
      if (obstacle.kind === 'knife') {
        // The blade only hurts while it is down at the table.
        if (obstacle.phase === 'down') {
          const blade = { x: obstacle.x + 4, y: FIELD.groundY - 110, width: 26, height: 110 };
          if (overlaps(box, blade)) {
            hit = true;
            reason = 'The carving knife got you! −1 life.';
          }
        }
      } else if (obstacle.kind === 'oven') {
        const body = { x: obstacle.x + 8, y: FIELD.groundY - 150, width: 114, height: 150 };
        if (overlaps(box, body)) {
          hit = true;
          reason = 'Into the oven! −1 life.';
        } else if (obstacle.fire) {
          const flames = { x: obstacle.x + 18, y: FIELD.groundY - 215, width: 94, height: 70 };
          if (overlaps(box, flames)) {
            hit = true;
            reason = 'The oven belched fire! −1 life.';
          }
        }
      } else if (!turkey.sliding || obstacle.kind === 'fence' || obstacle.kind === 'crate') {
        // Sliding ducks under pitchforks and rolling pins, never under a
        // fence or a crate: those you must jump.
        if (overlaps(box, obstacle)) {
          hit = true;
          reason = obstacle.kind === 'fence' ? 'Tripped on the fence! −1 life.'
            : obstacle.kind === 'crate' ? 'Crashed into a crate! −1 life.'
            : obstacle.kind === 'pin' ? 'Flattened by a rolling pin! −1 life.'
            : 'Poked by a pitchfork! −1 life.';
        }
      }
      if (hit) {
        hurtTurkey(reason);
        break;
      }
    }
  }

  if (game.state !== 'play') return;
  if (farmerCaught(world, turkey)) {
    game.message = 'The farmer grabbed you!';
    endRun(false);
    return;
  }
  if (hasEscaped(world)) {
    endRun(true);
  }
}

function drainEvents() {
  const world = game.world;
  for (const event of world.events) {
    if (event.type === 'nearMiss') {
      game.score += SCORE.nearMiss;
    } else if (event.type === 'knife') {
      audio.knife();
    } else if (event.type === 'oven') {
      audio.ovenDing();
    } else if (event.type === 'surge') {
      game.message = 'The farmer is gaining on you — RUN!';
      game.messageTime = 1.6;
      audio.shout();
    }
  }
  world.events.length = 0;
}

function stepTitle() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.toggleMute();
  if (actions & (ACTION_JUMP | ACTION_CONFIRM)) {
    audio.unlock();
    startRun();
  }
}

function stepPause() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.toggleMute();
  if (actions & ACTION_PAUSE) {
    game.state = 'play';
    game.stateTime = 0;
  } else if (actions & ACTION_RESTART) {
    startRun();
  }
}

function stepEnd() {
  // A short lockout so the jump that ended the run cannot restart it at once.
  game.stateTime += STEP;
  if (game.stateTime < 0.6) {
    input.takeActions();
    return;
  }
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.toggleMute();
  if (actions & (ACTION_JUMP | ACTION_CONFIRM | ACTION_RESTART)) {
    audio.unlock();
    startRun();
  }
}

function step(dt) {
  if (game.messageTime > 0) game.messageTime -= dt;
  if (game.state === 'title') stepTitle();
  else if (game.state === 'play') stepPlay(dt);
  else if (game.state === 'pause') stepPause();
  else stepEnd();
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  let guard = 0;
  while (accumulator >= STEP && guard < 5) {
    step(STEP);
    accumulator -= STEP;
    guard += 1;
  }
  if (guard === 5) accumulator = 0;
  render(ctx, game);
  requestAnimationFrame(frame);
}

// Menu buttons under the canvas (mouse play, no keyboard needed).
document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    audio.unlock();
    const action = button.getAttribute('data-action');
    if (action === 'start') input.press(ACTION_CONFIRM);
    else if (action === 'jump') input.press(ACTION_JUMP);
    else if (action === 'slide') input.press(ACTION_SLIDE);
    else if (action === 'bribe') input.press(ACTION_BRIBE);
    else if (action === 'hide') input.press(ACTION_HIDE);
    else if (action === 'restart') input.press(ACTION_RESTART);
    else if (action === 'pause') input.press(ACTION_PAUSE);
    else if (action === 'mute') {
      const muted = audio.toggleMute();
      button.textContent = muted ? '🔇 Sound: off' : '🔊 Sound: on';
    }
  });
});

// A handle for play-testing and for the screenshot staging: the tests drive
// the real game through it, never a private copy of the rules.
window.__turkey = {
  state() {
    return {
      state: game.state,
      score: Math.floor(game.score),
      distance: Math.floor(game.world.distance),
      lives: game.lives,
      zone: zoneAt(game.world.distance).name,
      corn: game.world.corn,
      farmer: game.world.farmer.state,
      farmerGap: Math.round(farmerGap(game.world, game.turkey)),
      turkeyY: Math.round(game.turkey.y),
      hidden: game.turkey.hidden,
      best: game.best,
    };
  },
  start(seed) {
    startRun(seed);
  },
  press(flag) {
    input.press(flag);
  },
  actions: { JUMP: ACTION_JUMP, SLIDE: ACTION_SLIDE, BRIBE: ACTION_BRIBE, HIDE: ACTION_HIDE, CONFIRM: ACTION_CONFIRM, PAUSE: ACTION_PAUSE, RESTART: ACTION_RESTART },
  debug: game,
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot, Number(params.get('seed') || 7), startRun, render, ctx);
} else {
  announce('Gravy Run. Press Space to run for the back door.');
  requestAnimationFrame(frame);
}
