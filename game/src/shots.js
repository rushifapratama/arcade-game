// The screenshot scenes behind ?shot=start|play|fury|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by an autopilot that
// flies the ship like a decent player (dodge what is coming, chase shards, bomb when
// cornered), so every frame is what a real game looks like and the same seed always
// gives the same frame. The end scene's pilot is deliberately sloppy — it never bombs
// and barely dodges — so it is caught out once the swarm speeds up, as a hurried
// player is.

import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const FURY_SECONDS = 55;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Score a candidate ship position: danger nearby is bad, shards nearby are good. */
function dangerAt(state, x, y, horizon) {
  let danger = 0;
  for (const e of state.enemies) {
    if (!e.active) continue;
    const ey = e.y + e.vy * horizon;
    const ex = e.kind === 1 ? e.baseX + Math.sin((e.t + horizon) * 2.6 + e.phase) * 80 : e.x;
    const d = Math.hypot(ex - x, ey - y);
    if (d < e.radius + PLAYER.radius + 26) danger += 1000 - d * 8;
    else if (d < 120) danger += (120 - d) * 0.5;
  }
  for (const b of state.enemyBullets) {
    if (!b.active) continue;
    const bx = b.x + b.vx * horizon;
    const by = b.y + b.vy * horizon;
    const d = Math.hypot(bx - x, by - y);
    if (d < PLAYER.radius + 14) danger += 1200 - d * 10;
    else if (d < 90) danger += (90 - d) * 0.8;
  }
  return danger;
}

function shardPull(state, x, y) {
  let pull = 0;
  for (const pk of state.pickups) {
    if (!pk.active) continue;
    const d = Math.hypot(pk.x - x, pk.y - y);
    if (d < 160) pull += (160 - d) * (pk.kind === 0 ? 0.35 : 0.8);
  }
  return pull;
}

/** Pick the safest of nine nearby target points; break ties toward the nearest shard. */
function autopilot(state, skill) {
  const p = state.player;
  const reach = PLAYER.speed * 0.45;
  let best = null;
  let bestScore = -Infinity;
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      const x = Math.min(FIELD.width - 20, Math.max(20, p.x + dx * reach));
      const y = Math.min(FIELD.height - 20, Math.max(100, p.y + dy * reach));
      const score = shardPull(state, x, y) - dangerAt(state, x, y, skill.horizon)
        - Math.abs(y - (FIELD.height - 140)) * 0.02 - Math.abs(x - FIELD.width / 2) * 0.015;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return best;
}

function steerToward(state, target, dt) {
  const p = state.player;
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return { x: 0, y: 0, pointer: false };
  const step = Math.min(dist, PLAYER.speed * dt);
  return { x: (dx / dist) * (step / (PLAYER.speed * dt)), y: (dy / dist) * (step / (PLAYER.speed * dt)), pointer: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Names: start, play, fury, end; anything else is start.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'fury' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0, pointer: false }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const skill = name === 'end' ? { horizon: 0.12 } : { horizon: 0.55 };
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'fury' ? FURY_SECONDS : PLAY_SECONDS;
  let target = { x: state.player.x, y: state.player.y };
  for (let i = 0; i < limit / STEP; i += 1) {
    if (i % 12 === 0) target = autopilot(state, skill);
    const steer = steerToward(state, target, STEP);
    // The end-scene pilot panics: it never bombs and only re-aims half as often.
    const bomb = name !== 'end' && state.player.invulnerable <= 0 && dangerAt(state, state.player.x, state.player.y, 0.25) > 900 && state.bombs > 0;
    if (world.step(STEP, steer, bomb, false) & EVENT_OVER) break;
    if (name === 'end' && i % 24 === 0) target = autopilot(state, skill);
  }
  const over = state.lives === 0;
  if (!over && (name === 'play' || name === 'fury')) {
    // Settle the frame: never catch a wave banner or a quiet sky — wait until the
    // banner is gone and at least four of the swarm are on screen (at most 8 more seconds).
    let active = 0;
    let deep = 0;
    for (let i = 0; i < 8 / STEP; i += 1) {
      active = 0;
      deep = 0;
      for (const e of state.enemies) {
        if (!e.active) continue;
        active += 1;
        if (e.y > 120) deep += 1;
      }
      // Four on screen, at least two properly inside the play area.
      if (state.bannerTimer <= 0 && active >= 4 && deep >= 2) break;
      if (i % 12 === 0) target = autopilot(state, skill);
      const steer = steerToward(state, target, STEP);
      if (world.step(STEP, steer, false, false) & EVENT_OVER) break;
    }
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
