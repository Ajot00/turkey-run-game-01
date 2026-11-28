// Deterministic staging for the screenshots: `?shot=<name>&seed=<n>` puts the
// real game into a chosen state and raises window.__shotReady once it is
// drawn, so the shot-taker captures a real render of the game's own code.
// The staged scenes are built only from the game's own pieces — the same
// world, turkey, farmer, oven and knife a player meets in a live run.

import { FIELD, TURKEY, ESCAPE_DISTANCE } from './config.js';
import { createWorld } from './world.js';

function placeFarmer(game, x, state) {
  game.world.farmer.x = x;
  game.world.farmer.state = state || 'chase';
}

function putObstacle(game, kind, x) {
  const spec = { fence: 64, crate: 62, pitchfork: 52, pin: 34, oven: 150, knife: 120 }[kind];
  const obstacle = {
    kind,
    x,
    y: FIELD.groundY - spec,
    width: kind === 'oven' ? 130 : kind === 'crate' ? 62 : kind === 'pin' ? 74 : kind === 'knife' ? 34 : kind === 'fence' ? 26 : 30,
    height: spec,
    passed: false,
    scored: true,
    timer: 2,
    phase: kind === 'knife' ? 'glint' : 'idle',
    fire: kind === 'oven',
  };
  if (kind === 'knife') {
    obstacle.y = FIELD.groundY - 190;
    obstacle.height = 120;
  }
  game.world.obstacles.push(obstacle);
  return obstacle;
}

function putPickup(game, kind, x, y) {
  game.world.pickups.push({ kind, x, y, size: 30, taken: false, bob: 0.6 });
}

function putHay(game, x) {
  game.world.haystacks.push({ x, width: 96, height: 84, used: false });
}

function drawOnce(game, render, ctx) {
  render(ctx, game);
  window.__shotReady = true;
}

export function stageShot(game, shot, seed, startRun, render, ctx) {
  window.__shotReady = false;
  window.__shotError = null;
  try {
    if (shot === 'title') {
      // The cover: the title screen over the farmyard at dawn, the turkey
      // waiting at the fence and the farmer already on his way.
      game.world = createWorld(seed);
      game.world.distance = 0;
      placeFarmer(game, 60, 'chase');
      putHay(game, 1050);
      game.state = 'title';
      game.stateTime = 0;
      drawOnce(game, render, ctx);
    } else if (shot === 'play') {
      // Mid-run in the farmyard: the turkey mid-jump over a fence, corn
      // ahead, the farmer closing in behind, HUD live.
      startRun(seed);
      game.world.distance = 60;
      game.world.corn = 3;
      game.score = 482;
      game.turkey.y = FIELD.groundY - TURKEY.height - 96;
      game.turkey.vy = -220;
      game.turkey.jumps = 1;
      putObstacle(game, 'fence', 430);
      putObstacle(game, 'crate', 880);
      putPickup(game, 'corn', 640, FIELD.groundY - 150);
      putPickup(game, 'corn', 690, FIELD.groundY - 150);
      putHay(game, 1080);
      placeFarmer(game, 150, 'chase');
      game.message = 'Jump the fence!';
      game.messageTime = 99;
      drawOnce(game, render, ctx);
    } else if (shot === 'kitchen') {
      // The kitchen zone: the oven belching fire and the carving knife
      // glinting mid-swing, the turkey sliding through the gravy.
      startRun(seed);
      game.world.distance = 760;
      game.world.corn = 1;
      game.score = 918;
      game.lives = 2;
      game.turkey.sliding = true;
      game.turkey.slideTimer = 0.5;
      const oven = putObstacle(game, 'oven', 620);
      oven.fire = true;
      oven.timer = 0.8;
      const knife = putObstacle(game, 'knife', 980);
      knife.phase = 'glint';
      putObstacle(game, 'pin', 1120);
      putPickup(game, 'drumstick', 520, FIELD.groundY - 140);
      placeFarmer(game, 110, 'chase');
      game.message = 'The oven is lit — slide under the knife!';
      game.messageTime = 99;
      drawOnce(game, render, ctx);
    } else if (shot === 'end') {
      // The escape: FREEDOM! with the final score on the board.
      startRun(seed);
      game.world.distance = ESCAPE_DISTANCE;
      game.score = 1240;
      game.best = { score: 1240, distance: ESCAPE_DISTANCE };
      game.state = 'escaped';
      game.stateTime = 1;
      game.world.farmer.x = -160;
      drawOnce(game, render, ctx);
    } else {
      window.__shotError = 'unknown shot: ' + shot;
    }
  } catch (error) {
    window.__shotError = String(error && error.message ? error.message : error);
  }
}
