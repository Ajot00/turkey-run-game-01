// The world: the three zones, the things that spawn in them, the pickups,
// the haystacks to hide in, and the farmer who chases, pecks and searches.
// The turkey stays near a fixed screen position and the world scrolls past
// it; distance is measured in metres, 12 pixels to the metre.

import { FIELD, ZONES, HAZARDS, PICKUPS, FARMER, TURKEY, SCORE, ESCAPE_DISTANCE } from './config.js';
import { createRandom, pick, range } from './random.js';

const PX_PER_METRE = 12;

export function zoneAt(distance) {
  for (const zone of ZONES) {
    if (distance >= zone.from && distance < zone.to) return zone;
  }
  return ZONES[ZONES.length - 1];
}

export function createWorld(seed) {
  const random = createRandom(seed);
  return {
    seed,
    random,
    distance: 0,
    speed: ZONES[0].speed,
    time: 0,
    nextSpawnX: FIELD.width + 200,
    obstacles: [],
    pickups: [],
    haystacks: [],
    corn: SCORE.startCorn,
    farmer: {
      x: -80,
      state: 'chase',
      timer: 0,
      suspicion: 1,
      surges: 0,
      slowTime: 0,
    },
    events: [],
  };
}

/** A fresh obstacle of the given kind, just off the right edge. */
function spawnObstacle(world, kind, x) {
  const spec = HAZARDS[kind];
  const obstacle = {
    kind,
    x,
    y: FIELD.groundY - spec.height,
    width: spec.width,
    height: spec.height,
    passed: false,
    scored: false,
    // The knife hangs above the ground and drops on a timer; the oven
    // belches fire on a cycle. Both telegraph before they hurt.
    timer: kind === 'knife' ? range(world.random, 0.4, 1.4) : range(world.random, 0.5, 2.0),
    phase: kind === 'knife' ? 'glint' : 'idle',
    fire: false,
  };
  if (kind === 'knife') {
    obstacle.y = FIELD.groundY - 190;
    obstacle.height = 120;
  }
  world.obstacles.push(obstacle);
}

function spawnPickup(world, x) {
  const roll = world.random();
  const kind = roll < 0.62 ? 'corn' : roll < 0.9 ? 'drumstick' : 'pie';
  world.pickups.push({
    kind,
    x,
    y: FIELD.groundY - 120 - world.random() * 90,
    size: PICKUPS[kind].size,
    taken: false,
    bob: world.random() * Math.PI * 2,
  });
}

function spawnHaystack(world, x) {
  world.haystacks.push({ x, width: 96, height: 84, used: false });
}

function maybeSpawn(world) {
  const zone = zoneAt(world.distance);
  const right = FIELD.width + 80;
  while (world.nextSpawnX < right + 600) {
    const x = world.nextSpawnX;
    const roll = world.random();
    if (roll < 0.16 && (zone.name === 'FARMYARD' || zone.name === 'BARN')) {
      spawnHaystack(world, x);
    } else if (roll < 0.34) {
      spawnPickup(world, x + 40);
    } else {
      spawnObstacle(world, pick(world.random, zone.hazards), x);
      // Knives and ovens never share a spawn with another hazard: the
      // kitchen stays readable instead of becoming a wall.
      if (world.obstacles[world.obstacles.length - 1].kind === 'knife') {
        world.nextSpawnX += 220;
      }
    }
    world.nextSpawnX += zone.spawnGap * range(world.random, 0.85, 1.3);
  }
}

/** The farmer's mind: chase, stop to peck bribed corn, or search a haystack.
 *  He and the turkey both run over the same ground: on screen he gains
 *  exactly by how much faster he runs than the turkey is travelling, and
 *  falls behind by the same measure. While the turkey hides, the run stops,
 *  so he paces in place instead of scrolling away. */
export function updateFarmer(world, dt, turkey) {
  const farmer = world.farmer;
  if (farmer.state === 'peck') {
    // He stands still in the world while the turkey runs on, so on screen
    // he slides backwards with the scrolling ground.
    farmer.x -= world.speed * dt;
    farmer.timer -= dt;
    if (farmer.timer <= 0) farmer.state = 'chase';
    return;
  }
  if (farmer.state === 'search') {
    farmer.timer -= dt;
    farmer.suspicion = Math.max(0, farmer.suspicion - FARMER.suspicionDrain * dt);
    // He paces back and forth in front of the haystack, getting nowhere.
    farmer.x += Math.sin(world.time * 6) * 30 * dt;
    if (farmer.timer <= 0) {
      farmer.state = 'chase';
      farmer.x -= 140;
      farmer.suspicion = 1;
    }
    return;
  }
  // Chase: he runs a fixed margin faster than the zone's ground speed, so
  // he gains on an idle turkey and loses ground to one holding → to hurry.
  // Hang back too long and he breaks into a surge to close the gap.
  const zoneSpeed = zoneAt(world.distance).speed;
  let farmerSpeed = zoneSpeed + FARMER.advantage;
  if (turkey.pace < 0) {
    farmer.slowTime += dt;
    if (farmer.slowTime > 2.5 && farmer.surges < 3) {
      farmerSpeed = zoneSpeed + FARMER.surgeAdvantage;
      farmer.surges += 1;
      farmer.slowTime = 0;
      world.events.push({ type: 'surge' });
    }
  } else {
    farmer.slowTime = 0;
  }
  if (turkey.hidden) farmerSpeed = zoneSpeed * 0.7;
  farmer.x += (farmerSpeed - world.speed) * dt;
  // Never drift so far off screen that he can never come back.
  if (farmer.x < -160) farmer.x = -160;
}

/** Move the world one fixed step. Returns nothing; events land in world.events. */
export function updateWorld(world, dt, turkey) {
  world.time += dt;
  const zone = zoneAt(world.distance);
  // Hiding stops the run dead: the turkey is not travelling, so nothing scrolls.
  world.speed = turkey.hidden ? 0 : zone.speed + turkey.pace * 60;
  world.distance += (world.speed * dt) / PX_PER_METRE;
  maybeSpawn(world);

  const scroll = world.speed * dt;
  for (const obstacle of world.obstacles) {
    obstacle.x -= scroll;
    if (obstacle.kind === 'knife') {
      obstacle.timer -= dt;
      if (obstacle.phase === 'glint' && obstacle.timer <= 0) {
        obstacle.phase = 'drop';
        obstacle.timer = 0.16;
        world.events.push({ type: 'knife' });
      } else if (obstacle.phase === 'drop' && obstacle.timer <= 0) {
        obstacle.phase = 'down';
        obstacle.timer = 0.5;
      } else if (obstacle.phase === 'down' && obstacle.timer <= 0) {
        obstacle.phase = 'rise';
        obstacle.timer = 0.5;
      } else if (obstacle.phase === 'rise' && obstacle.timer <= 0) {
        obstacle.phase = 'glint';
        obstacle.timer = HAZARDS.knife.swingTime;
      }
    }
    if (obstacle.kind === 'oven') {
      obstacle.timer -= dt;
      if (obstacle.timer <= 0) {
        obstacle.fire = !obstacle.fire;
        obstacle.timer = obstacle.fire ? 0.9 : HAZARDS.oven.fireTime;
        if (obstacle.fire) world.events.push({ type: 'oven' });
      }
    }
    // A hazard that slips past the turkey unhit is a near miss worth points.
    if (!obstacle.passed && obstacle.x + obstacle.width < turkey.x) {
      obstacle.passed = true;
      if (!obstacle.scored) world.events.push({ type: 'nearMiss', kind: obstacle.kind });
    }
  }
  for (const pickup of world.pickups) {
    pickup.x -= scroll;
    pickup.bob += dt * 4;
  }
  for (const hay of world.haystacks) hay.x -= scroll;

  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -160);
  world.pickups = world.pickups.filter((p) => p.x > -80 && !p.taken);
  world.haystacks = world.haystacks.filter((h) => h.x + h.width > -160);

  updateFarmer(world, dt, turkey);
}

/** Toss corn behind the turkey: the farmer stops to peck it. */
export function bribeFarmer(world) {
  if (world.corn < SCORE.bribeCost) return false;
  if (world.farmer.state !== 'chase') return false;
  world.corn -= SCORE.bribeCost;
  world.farmer.state = 'peck';
  world.farmer.timer = FARMER.peckTime;
  world.events.push({ type: 'bribe' });
  return true;
}

/** Duck into the haystack the turkey is standing beside, if there is one. */
export function hideInHay(world, turkey) {
  if (turkey.hidden) return false;
  for (const hay of world.haystacks) {
    if (!hay.used && turkey.x + turkey.width > hay.x && turkey.x < hay.x + hay.width) {
      hay.used = true;
      turkey.hidden = true;
      world.farmer.state = 'search';
      world.farmer.timer = FARMER.searchTime;
      world.events.push({ type: 'hide' });
      return true;
    }
  }
  return false;
}

/** The turkey steps out of the haystack and runs on. */
export function leaveHay(turkey) {
  turkey.hidden = false;
}

export function hasEscaped(world) {
  return world.distance >= ESCAPE_DISTANCE;
}

export function farmerGap(world, turkey) {
  return turkey.x - world.farmer.x;
}

export function farmerCaught(world, turkey) {
  return !turkey.hidden && farmerGap(world, turkey) <= FARMER.catchDistance;
}
