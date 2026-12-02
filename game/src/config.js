// NOVA DRIFT — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  speed: 460,
  /** Seconds of mercy-blink after a hit. */
  invulnerable: 2,
  /** Seconds between autofire shots. */
  fireInterval: 0.16,
  bulletSpeed: 780,
  /** How far below the top edge the ship may fly. */
  topMargin: 90,
};

export const LIVES = 3;
export const BOMBS_START = 2;
export const BOMBS_MAX = 3;

/** Seconds a kill chain stays alive; each kill inside it raises the combo. */
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
/** Points for a bullet that grazes the ship without hitting it. */
export const GRAZE_POINTS = 15;
export const GRAZE_RADIUS = 30;

export const ENEMY = {
  drifter: { hp: 1, speed: 130, radius: 16, score: 100 },
  weaver: { hp: 1, speed: 150, radius: 15, score: 150 },
  gunner: { hp: 3, speed: 110, radius: 20, score: 300 },
  rusher: { hp: 1, speed: 300, radius: 13, score: 200 },
};

export const SHARD = { radius: 9, speed: 170, points: 25 };

/** A wave lasts until its spawn budget is spent and the sky is clear. */
export const WAVE = {
  /** Seconds between spawns on wave 1; each wave multiplies it by this. */
  interval: 0.9,
  intervalScale: 0.9,
  minInterval: 0.28,
  /** Extra enemies budgeted per wave. */
  budgetBase: 10,
  budgetPerWave: 6,
  /** Speed multiplier per wave, capped. */
  speedScale: 1.06,
  speedMax: 1.8,
  /** Wave on which each enemy type first appears. */
  gunnerFrom: 2,
  rusherFrom: 3,
};

export const POWERUP = {
  /** Seconds a spread shot lasts. */
  spreadSeconds: 15,
  /** Chance a kill drops a shard. */
  shardChance: 0.55,
  /** Chance a kill drops a power-up instead of a shard. */
  powerChance: 0.07,
};

/** How many particles and floating texts can exist at once; pools are allocated once. */
export const POOL = { particles: 320, floaters: 24, bullets: 96, enemyBullets: 96, enemies: 40, pickups: 48 };

export const PALETTE = {
  backdrop: '#070a18',
  spaceTop: '#0a1030',
  spaceBottom: '#12041f',
  nebulaA: '#1b2a6b',
  nebulaB: '#4b1160',
  player: '#4ef3ff',
  playerCore: '#e8feff',
  bullet: '#b8f6ff',
  enemyBullet: '#ff5d7a',
  drifter: '#ff7a3d',
  weaver: '#c86bff',
  gunner: '#ff4d6d',
  rusher: '#ffd23d',
  shard: '#ffe45e',
  powerSpread: '#4dff9d',
  powerShield: '#5aa8ff',
  powerBomb: '#ff9d4d',
  panel: '#0d1330',
  panelEdge: '#2b3a7a',
  text: '#eef2ff',
  muted: '#8b96c2',
  danger: '#ff4d6d',
  gold: '#ffd23d',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-drift.best';
