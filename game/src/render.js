// Every pixel of GRAVY RUN is drawn here, in code: the turkey, the farmer,
// the farmyard, the barn, the kitchen, the oven, the carving knife, the HUD
// and every menu. No image file is loaded anywhere in the game.

import { FIELD, PALETTE, FONT, ESCAPE_DISTANCE } from './config.js';
import { zoneAt } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function zoneFor(game) {
  // The escape ends outside, in the sunset — never inside the kitchen.
  if (game.state === 'escaped') return { name: 'FARMYARD' };
  return zoneAt(game.world.distance);
}

function drawSky(ctx, game) {
  const zone = zoneFor(game);
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  if (zone.name === 'KITCHEN') {
    gradient.addColorStop(0, '#e8b06a');
    gradient.addColorStop(0.55, PALETTE.kitchenWall);
    gradient.addColorStop(1, PALETTE.kitchenFloor);
  } else if (zone.name === 'BARN') {
    gradient.addColorStop(0, '#7a4a21');
    gradient.addColorStop(0.6, '#5d3a1a');
    gradient.addColorStop(1, '#4a2d12');
  } else {
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  if (zone.name !== 'KITCHEN') {
    // A low autumn sun the turkey is running away from — and towards.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1050, 150, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.beginPath();
    ctx.arc(1050, 150, 92, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Kitchen window: the way out, lit by the same sunset.
    ctx.fillStyle = '#3a2c1e';
    roundRect(ctx, 880, 90, 260, 190, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(896, 106, 228, 158);
    ctx.fillStyle = '#f4845f';
    ctx.fillRect(896, 190, 228, 74);
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(1010, 106);
    ctx.lineTo(1010, 264);
    ctx.moveTo(896, 185);
    ctx.lineTo(1124, 185);
    ctx.stroke();
  }
}

function drawScenery(ctx, game) {
  const zone = zoneFor(game);
  const scroll = game.world.distance * 12;
  ctx.save();
  if (zone.name === 'FARMYARD') {
    // Rolling hills and a red barn on the horizon.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 500 + Math.sin((x + scroll * 0.3) / 260) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnRed;
    const barnX = 820 - ((scroll * 0.3) % 1600);
    ctx.fillRect(barnX, 380, 220, 140);
    ctx.beginPath();
    ctx.moveTo(barnX - 14, 384);
    ctx.lineTo(barnX + 110, 300);
    ctx.lineTo(barnX + 234, 384);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnTrim;
    ctx.fillRect(barnX + 92, 440, 36, 80);
    // Fence posts marching past.
    ctx.fillStyle = PALETTE.fenceWood;
    for (let x = -((scroll) % 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, 560, 10, 60);
    }
    ctx.fillRect(0, 572, FIELD.width, 8);
    ctx.fillRect(0, 596, FIELD.width, 8);
  } else if (zone.name === 'BARN') {
    // Barn interior: wooden beams and hanging lanterns.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let x = -((scroll * 0.5) % 320); x < FIELD.width; x += 320) {
      ctx.fillRect(x, 0, 26, FIELD.groundY);
    }
    ctx.fillStyle = '#e8c9a0';
    for (let x = 120 - ((scroll * 0.5) % 320); x < FIELD.width; x += 320) {
      ctx.beginPath();
      ctx.arc(x, 120, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.arc(x, 120, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c9a0';
    }
    // Hay bales stacked against the back wall.
    ctx.fillStyle = PALETTE.hayDark;
    for (let x = 40 - ((scroll * 0.5) % 420); x < FIELD.width; x += 420) {
      ctx.beginPath();
      ctx.arc(x, FIELD.groundY - 26, 52, Math.PI, 0);
      ctx.fill();
    }
  } else {
    // Kitchen: chequered floor and a dresser with plates.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let x = 0; x < FIELD.width; x += 120) {
      for (let y = FIELD.groundY; y < FIELD.height; y += 60) {
        if (((x / 120) + ((y - FIELD.groundY) / 60)) % 2 === 0) ctx.fillRect(x, y, 120, 60);
      }
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(60, 300, 180, 18);
    ctx.fillStyle = '#f4e1c1';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(90 + i * 40, 292, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
}

function drawHaystack(ctx, hay) {
  ctx.fillStyle = PALETTE.hayDark;
  ctx.beginPath();
  ctx.moveTo(hay.x - 8, FIELD.groundY);
  ctx.quadraticCurveTo(hay.x + hay.width / 2, FIELD.groundY - hay.height - 26, hay.x + hay.width + 8, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.hay;
  ctx.lineWidth = 4;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(hay.x + 12 + i * 18, FIELD.groundY - 12);
    ctx.quadraticCurveTo(hay.x + 16 + i * 18, FIELD.groundY - 44 - (i % 2) * 14, hay.x + 20 + i * 18, FIELD.groundY - 62);
    ctx.stroke();
  }
}

function drawTurkey(ctx, turkey, time) {
  if (turkey.hidden) return;
  const x = turkey.x;
  const y = turkey.y;
  const sliding = turkey.sliding;
  const blink = turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const runBob = turkey.y >= FIELD.groundY - turkey.height - 0.5
    ? Math.sin(turkey.runPhase) * 3 : 0;
  ctx.save();
  ctx.translate(x, y + runBob);
  if (sliding) {
    // Gravy slip: low, flat and fast, beak first.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(34, 44, 36, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(70, 36, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(80, 32);
    ctx.lineTo(94, 38);
    ctx.lineTo(80, 43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyTail[1];
    ctx.beginPath();
    ctx.moveTo(2, 44);
    ctx.lineTo(-16, 34);
    ctx.lineTo(-14, 50);
    ctx.closePath();
    ctx.fill();
  } else {
    // Tail fan, fanned wide and wobbling with the run.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + Math.sin(turkey.runPhase * 0.5) * 0.05;
      ctx.save();
      ctx.translate(16, 34);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body and wing.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(32, 34, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWing;
    const wingFlap = Math.sin(turkey.runPhase * 2) * 6;
    ctx.beginPath();
    ctx.ellipse(28, 32 + wingFlap * 0.4, 15, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Legs, scissoring with the run.
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    const legSwing = Math.sin(turkey.runPhase) * 10;
    ctx.beginPath();
    ctx.moveTo(28, 52);
    ctx.lineTo(28 + legSwing, 58);
    ctx.moveTo(38, 52);
    ctx.lineTo(38 - legSwing, 58);
    ctx.stroke();
    // Head, beak and wattle.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(54, 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(58, 11, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(64, 10);
    ctx.lineTo(78, 15);
    ctx.lineTo(64, 19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(58, 24, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (blink) ctx.globalAlpha = 1;
}

function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  if (x < -120) return;
  const y = FIELD.groundY - FARMER_HEIGHT;
  const bob = Math.sin(time * 11) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  if (farmer.state === 'peck') {
    // Bent double over the bribed corn, hat over his eyes.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.beginPath();
    ctx.ellipse(33, 78, 26, 24, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.ellipse(48, 62, 20, 15, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(64, 66, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(62, 56, 16, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Running hard, arms reaching for the turkey.
    const legSwing = Math.sin(time * 11) * 12;
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(28, 78);
    ctx.lineTo(28 + legSwing, 106);
    ctx.moveTo(40, 78);
    ctx.lineTo(40 - legSwing, 106);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    roundRect(ctx, 18, 52, 32, 34, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, 14, 30, 40, 28, 8);
    ctx.fill();
    // Reaching arms.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(48, 38);
    ctx.lineTo(70, 30 + Math.sin(time * 11) * 4);
    ctx.moveTo(48, 48);
    ctx.lineTo(68, 48 - Math.sin(time * 11) * 4);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(72, 30, 5, 0, Math.PI * 2);
    ctx.arc(70, 48, 5, 0, Math.PI * 2);
    ctx.fill();
    // Head: red face, moustache, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(34, 16, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(24, 20, 20, 5);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(34, 6, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(24, -6, 20, 12);
    if (farmer.state === 'search') {
      // Hand shading his eyes, looking for the hidden turkey.
      ctx.strokeStyle = PALETTE.farmerSkin;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(44, 34);
      ctx.lineTo(56, 12);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const FARMER_HEIGHT = 108;

function drawObstacle(ctx, obstacle, time) {
  const x = obstacle.x;
  const groundY = FIELD.groundY;
  if (obstacle.kind === 'fence') {
    ctx.fillStyle = PALETTE.fenceWood;
    ctx.fillRect(x, groundY - 64, 8, 64);
    ctx.fillRect(x + 18, groundY - 64, 8, 64);
    ctx.fillRect(x - 4, groundY - 58, 34, 8);
    ctx.fillRect(x - 4, groundY - 34, 34, 8);
  } else if (obstacle.kind === 'crate') {
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(x, groundY - 62, 62, 62);
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, groundY - 60, 58, 58);
    ctx.beginPath();
    ctx.moveTo(x + 2, groundY - 60);
    ctx.lineTo(x + 60, groundY - 2);
    ctx.moveTo(x + 60, groundY - 60);
    ctx.lineTo(x + 2, groundY - 2);
    ctx.stroke();
  } else if (obstacle.kind === 'pitchfork') {
    ctx.strokeStyle = '#8a8f98';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 15, groundY);
    ctx.lineTo(x + 15, groundY - 52);
    ctx.moveTo(x + 5, groundY - 52);
    ctx.lineTo(x + 5, groundY - 40);
    ctx.moveTo(x + 15, groundY - 52);
    ctx.lineTo(x + 15, groundY - 38);
    ctx.moveTo(x + 25, groundY - 52);
    ctx.lineTo(x + 25, groundY - 40);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.fenceWood;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 15, groundY - 52);
    ctx.lineTo(x + 15, groundY);
    ctx.stroke();
  } else if (obstacle.kind === 'pin') {
    // A rolling pin, rolling: it spins as it comes.
    ctx.save();
    ctx.translate(x + 37, groundY - 17);
    ctx.rotate(time * 6);
    ctx.fillStyle = '#d9b48a';
    roundRect(ctx, -37, -12, 74, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-46, -7, 10, 14);
    ctx.fillRect(36, -7, 10, 14);
    ctx.restore();
  } else if (obstacle.kind === 'oven') {
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, groundY - 150, 130, 150, 10);
    ctx.fill();
    ctx.fillStyle = '#1c212b';
    roundRect(ctx, x + 14, groundY - 118, 102, 66, 8);
    ctx.fill();
    if (obstacle.fire) {
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.moveTo(x + 22, groundY - 56);
      for (let i = 0; i < 5; i += 1) {
        const fx = x + 26 + i * 18;
        const fh = 34 + Math.sin(time * 14 + i * 2) * 12;
        ctx.lineTo(fx, groundY - 56 - fh);
        ctx.lineTo(fx + 9, groundY - 56);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.beginPath();
      ctx.arc(x + 65, groundY - 84, 16 + Math.sin(time * 12) * 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.font = 'bold 20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('350°F', x + 65, groundY - 76);
    }
    ctx.fillStyle = '#c9ced6';
    ctx.fillRect(x + 14, groundY - 38, 102, 8);
    ctx.beginPath();
    ctx.arc(x + 65, groundY - 22, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (obstacle.kind === 'knife') {
    // The carving knife hangs from a hook and drops on its timer.
    // It glints first — the glint is the warning, the drop is the joke.
    const drop = obstacle.phase === 'down' ? 96 : obstacle.phase === 'drop' ? 48 : 0;
    const glint = obstacle.phase === 'glint' && Math.floor(time * 6) % 2 === 0;
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 17, groundY - 190);
    ctx.lineTo(x + 17, groundY - 150 + drop);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 17, groundY - 148 + drop);
    ctx.rotate(0.5);
    ctx.fillStyle = glint ? '#ffffff' : PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-8, -58);
    ctx.lineTo(8, -58);
    ctx.lineTo(2, 34);
    ctx.lineTo(-8, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -8, -78, 16, 22, 5);
    ctx.fill();
    if (glint) {
      ctx.strokeStyle = '#fff7ae';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(-34, -52);
      ctx.moveTo(22, -30);
      ctx.lineTo(34, -42);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPickup(ctx, pickup) {
  const y = pickup.y + Math.sin(pickup.bob) * 5;
  const x = pickup.x;
  if (pickup.kind === 'corn') {
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(x + 15, y + 15, 11, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cornLeaf;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 28);
    ctx.lineTo(x + 15, y + 34);
    ctx.lineTo(x + 26, y + 28);
    ctx.closePath();
    ctx.fill();
  } else if (pickup.kind === 'drumstick') {
    ctx.fillStyle = PALETTE.drumstick;
    ctx.beginPath();
    ctx.ellipse(x + 15, y + 14, 13, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4e1c1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 24, y + 22);
    ctx.lineTo(x + 32, y + 32);
    ctx.stroke();
  } else {
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.arc(x + 15, y + 15, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4e1c1';
    ctx.fillRect(x, y + 15, 30, 5);
  }
}

function heart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ff5349' : 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.bezierCurveTo(x - 10, y - 2, x - 5, y - 10, x, y - 4);
  ctx.bezierCurveTo(x + 5, y - 10, x + 10, y - 2, x, y + 8);
  ctx.fill();
}

function drawHud(ctx, game) {
  const world = game.world;
  const zone = zoneAt(world.distance);
  const distance = Math.floor(world.distance);
  const remaining = Math.max(0, ESCAPE_DISTANCE - distance);
  ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
  roundRect(ctx, 16, 12, 1248, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', 36, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText(String(Math.floor(game.score)), 36, 62);
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('DISTANCE TO FREEDOM', 640, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText(remaining + ' m', 640, 62);
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LIVES', 1150, 34);
  for (let i = 0; i < 3; i += 1) heart(ctx, 1120 + i * 34, 44, i < game.lives);
  // Zone badge and corn pouch, second row, on their own dark chip.
  ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
  roundRect(ctx, 16, 88, 440, 26, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillText('ZONE ' + (zone.name === 'FARMYARD' ? '1' : zone.name === 'BARN' ? '2' : '3') + ' · ' + zone.name, 36, 106);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('🌽 × ' + world.corn + '   (C to bribe)', 260, 106);
  // The farmer meter: how close his hands are to the turkey.
  const gap = Math.max(0, Math.min(1, (game.turkey.x - world.farmer.x) / 420));
  ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
  roundRect(ctx, 880, 88, 368, 26, 8);
  ctx.fill();
  ctx.fillStyle = gap > 0.55 ? PALETTE.good : gap > 0.3 ? PALETTE.panelEdge : PALETTE.danger;
  roundRect(ctx, 884, 92, 360 * gap, 18, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'center';
  const farmerLabel = 'FARMER  ' + (world.farmer.state === 'peck' ? '— PECKING CORN!' : world.farmer.state === 'search' ? '— SEARCHING THE HAY…' : gap > 0.55 ? '— FAR BEHIND' : gap > 0.3 ? '— CLOSING IN' : '— RIGHT BEHIND YOU!');
  ctx.strokeStyle = 'rgba(20, 12, 8, 0.9)';
  ctx.lineWidth = 4;
  ctx.strokeText(farmerLabel, 1064, 106);
  ctx.fillText(farmerLabel, 1064, 106);
  if (game.messageTime > 0 && game.message) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.8)';
    const w = ctx.measureText(game.message).width + 36;
    roundRect(ctx, 640 - w / 2, 128, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(game.message, 640, 151);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(20, 10, 6, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText('THANKSGIVING MORNING · THE FARM', 640, 118);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.font = 'bold 108px ' + FONT;
  ctx.fillText('GRAVY RUN', 640, 232);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px ' + FONT;
  ctx.fillText('The Great Turkey Escape', 640, 282);
  ctx.font = '20px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Giblet the turkey is on the menu. Outrun the farmer, dodge the oven', 640, 326);
  ctx.fillText('and the carving knife — slip in the gravy, bribe him with corn,', 640, 354);
  ctx.fillText('hide in the hay, and reach the back door.', 640, 382);
  // The dominant number: how far freedom is.
  ctx.fillStyle = '#241a12';
  roundRect(ctx, 400, 412, 480, 84, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 400, 412, 480, 84, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.font = 'bold 42px ' + FONT;
  ctx.fillText('1000 m TO FREEDOM', 640, 468);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('▶  PRESS SPACE TO RUN', 640, 544);
  ctx.font = '18px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SPACE jump (×2) · ↓ gravy slide · C corn bribe · S hide in hay · P pause · M mute', 640, 584);
  ctx.fillText('or tap the buttons below — mouse plays too', 640, 612);
  if (game.best.score > 0) {
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText('BEST: ' + game.best.score + ' pts · ' + game.best.distance + ' m', 640, 652);
  }
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 10, 6, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '24px ' + FONT;
  ctx.fillText('P to keep running · R to start over', 640, 380);
}

function drawEnd(ctx, game) {
  const escaped = game.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(30, 60, 20, 0.55)' : 'rgba(40, 10, 6, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 96px ' + FONT;
    ctx.fillText('FREEDOM!', 640, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '28px ' + FONT;
    ctx.fillText('Giblet slipped out the back door into the autumn sunset.', 640, 292);
    ctx.fillText('Thanksgiving is cancelled — for this turkey, anyway.', 640, 328);
  } else {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 96px ' + FONT;
    ctx.fillText('CAUGHT!', 640, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '28px ' + FONT;
    ctx.fillText('The farmer got his turkey — but the farm is full of turkeys,', 640, 292);
    ctx.fillText('and this one has learned a few tricks.', 640, 328);
  }
  ctx.fillStyle = '#241a12';
  roundRect(ctx, 390, 368, 500, 118, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 390, 368, 500, 118, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillText('SCORE', 490, 402);
  ctx.fillText('DISTANCE', 640, 402);
  ctx.fillText('BEST', 790, 402);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 36px ' + FONT;
  ctx.fillText(String(Math.floor(game.score)), 490, 448);
  ctx.fillText(Math.floor(game.world.distance) + ' m', 640, 448);
  ctx.fillText(String(game.best.score), 790, 448);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('▶  PRESS R TO RUN AGAIN', 640, 548);
  ctx.font = '18px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('or click the Run again button below', 640, 584);
}

export function render(ctx, game) {
  const time = game.world.time;
  drawSky(ctx, game);
  drawScenery(ctx, game);
  drawGround(ctx);
  for (const hay of game.world.haystacks) drawHaystack(ctx, hay);
  for (const pickup of game.world.pickups) drawPickup(ctx, pickup);
  for (const obstacle of game.world.obstacles) drawObstacle(ctx, obstacle, time);
  drawFarmer(ctx, game.world.farmer, time);
  drawTurkey(ctx, game.turkey, time);
  if (game.state === 'play' || game.state === 'pause') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'pause') drawPause(ctx);
  else if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game);
}
