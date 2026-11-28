// GRAVY RUN — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second, whatever the display rate. */
export const STEP = 1 / 60;

/** How far the turkey must run to escape out the back door, in metres. */
export const ESCAPE_DISTANCE = 1000;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 58,
  runSpeed: 300,
  maxSpeed: 460,
  jumpSpeed: 880,
  doubleJumpSpeed: 780,
  gravity: 2500,
  slideTime: 0.65,
  slideHeight: 30,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const FARMER = {
  width: 66,
  height: 108,
  catchDistance: 46,
  /** How much faster than the zone's ground speed he runs at base pace:
   *  he gains on an idle turkey, and loses ground to one holding →. */
  advantage: 30,
  surgeAdvantage: 150,
  peckTime: 2.2,
  searchTime: 2.6,
  suspicionDrain: 0.5,
};

/** One obstacle kind per row: what it is, where it lives, how it hurts. */
export const HAZARDS = {
  fence: { width: 26, height: 64, jumpable: true, slideUnder: false },
  crate: { width: 62, height: 62, jumpable: true, slideUnder: false },
  pitchfork: { width: 30, height: 52, jumpable: true, slideUnder: true },
  pin: { width: 74, height: 34, jumpable: true, slideUnder: true },
  oven: { width: 130, height: 150, jumpable: true, slideUnder: false, fireTime: 2.4 },
  knife: { width: 34, height: 120, jumpable: false, slideUnder: true, swingTime: 1.1 },
};

/** Pickups: corn feeds the bribe pouch, drumstick pays points, pie heals. */
export const PICKUPS = {
  corn: { size: 30, points: 10 },
  drumstick: { size: 34, points: 50 },
  pie: { size: 34, points: 25 },
};

/**
 * The three zones of one run: the farmyard, the barn, then the kitchen.
 * Each zone is harder than the last — faster ground, tighter spawns, and
 * the oven and the carving knife only show up once you are inside.
 */
export const ZONES = [
  { name: 'FARMYARD', from: 0, to: 320, speed: 300, spawnGap: 340, hazards: ['fence', 'crate', 'pitchfork'] },
  { name: 'BARN', from: 320, to: 680, speed: 360, spawnGap: 290, hazards: ['crate', 'pitchfork', 'pin', 'fence'] },
  { name: 'KITCHEN', from: 680, to: 1000, speed: 420, spawnGap: 250, hazards: ['oven', 'knife', 'pin', 'crate'] },
];

export const SCORE = {
  perMetre: 1,
  nearMiss: 15,
  bribeCost: 1,
  startCorn: 2,
};

export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e3645a',
  sun: '#ffd166',
  hillFar: '#b5651d',
  hillNear: '#8a4b2a',
  ground: '#7a4a21',
  groundTop: '#a4713a',
  fenceWood: '#6b4226',
  hay: '#e9c46a',
  hayDark: '#c9a227',
  barnRed: '#a83226',
  barnTrim: '#f4e1c1',
  kitchenWall: '#f2d8a7',
  kitchenFloor: '#c98f5f',
  ovenBody: '#3d4451',
  ovenFire: '#ff7b24',
  ovenGlow: '#ffb703',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5b3a1e',
  turkeyBody: '#8a5a2b',
  turkeyWing: '#6e4520',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c0392b'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9a441',
  corn: '#f2c94c',
  cornLeaf: '#5a8f3c',
  drumstick: '#c98a4b',
  pie: '#d97b4f',
  panel: '#241a12',
  panelEdge: '#f2c94c',
  text: '#fff7e6',
  muted: '#e8c9a0',
  danger: '#ff5349',
  good: '#7ee081',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score and best distance are kept between visits (this browser only). */
export const BEST_KEY = 'gravy-run.best';
export const MUTE_KEY = 'gravy-run.muted';
