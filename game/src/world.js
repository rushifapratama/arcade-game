// The whole game state and its rules: the ship, its bullets, four enemy kinds, enemy
// shots, star shards, power-ups, particles, floating score text and the wave machine.
// Everything runs in fixed steps from a seeded random source, so a staged screenshot
// is a real game played forward, never a posed picture.

import {
  BOMBS_MAX, BOMBS_START, COMBO_MAX, COMBO_WINDOW, ENEMY, FIELD, GRAZE_POINTS,
  GRAZE_RADIUS, LIVES, PLAYER, POOL, POWERUP, SHARD, STEP, WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_BOMB = 8;
export const EVENT_POWER = 16;
export const EVENT_SHOOT = 32;

const KIND = { drifter: 0, weaver: 1, gunner: 2, rusher: 3 };
const POWER_KIND = { spread: 0, shield: 1, bomb: 2 };

function blankEnemy() {
  return { active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, hp: 1, radius: 10, score: 0, t: 0, baseX: 0, fireIn: 0, phase: 0 };
}
function blankBullet() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, radius: 4 };
}
function blankPickup() {
  return { active: false, kind: 0, x: 0, y: 0, vy: 0, t: 0, power: -1 };
}
function blankParticle() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff' };
}
function blankFloater() {
  return { active: false, x: 0, y: 0, text: '', life: 0, color: '#fff', size: 16 };
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    lives: LIVES,
    bombs: BOMBS_START,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    /** Best combo this run, shown on the game-over screen. */
    bestCombo: 0,
    kills: 0,
    grazes: 0,
    spreadTimer: 0,
    shield: false,
    shake: 0,
    /** Seconds left on the wave-clear banner. */
    bannerTimer: 0,
    bannerText: '',
    /** Brief freeze after a big kill, in seconds. */
    hitStop: 0,
    player: {
      x: FIELD.width / 2, y: FIELD.height - 80, vx: 0, vy: 0,
      invulnerable: 0, fireIn: 0, alive: true, thrust: 0,
    },
    enemies: Array.from({ length: POOL.enemies }, blankEnemy),
    bullets: Array.from({ length: POOL.bullets }, blankBullet),
    enemyBullets: Array.from({ length: POOL.enemyBullets }, blankBullet),
    pickups: Array.from({ length: POOL.pickups }, blankPickup),
    particles: Array.from({ length: POOL.particles }, blankParticle),
    floaters: Array.from({ length: POOL.floaters }, blankFloater),
    stars: [],
  };
  // A three-layer starfield, seeded once so the title screen always looks the same.
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 42; i += 1) {
      state.stars.push({
        x: random.range(0, FIELD.width), y: random.range(0, FIELD.height),
        layer, size: random.range(1, 2.4), twinkle: random.range(0, Math.PI * 2),
      });
    }
  }

  let spawnIn = 1.2;
  let spawnBudget = 0;
  let waveActive = false;

  function waveSpeed() {
    return Math.min(WAVE.speedMax, Math.pow(WAVE.speedScale, state.wave - 1));
  }
  function waveInterval() {
    return Math.max(WAVE.minInterval, WAVE.interval * Math.pow(WAVE.intervalScale, state.wave - 1));
  }
  function startWave() {
    spawnBudget = WAVE.budgetBase + WAVE.budgetPerWave * (state.wave - 1);
    spawnIn = 0.8;
    waveActive = true;
    state.bannerText = `WAVE ${state.wave}`;
    state.bannerTimer = 1.6;
  }
  function aliveEnemies() {
    let count = 0;
    for (const e of state.enemies) if (e.active) count += 1;
    return count;
  }
  function free(list) {
    for (const item of list) if (!item.active) return item;
    return null;
  }
  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(state.particles);
      if (!p) return;
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.maxLife = random.range(0.25, 0.7);
      p.life = p.maxLife;
      p.size = random.range(2, 5);
      p.color = color;
    }
  }
  function floater(x, y, text, color, size) {
    const f = free(state.floaters);
    if (!f) return;
    f.active = true;
    f.x = x;
    f.y = y;
    f.text = text;
    f.life = 0.9;
    f.color = color;
    f.size = size ?? 16;
  }
  function addScore(base, x, y) {
    const mult = 1 + Math.min(state.combo, COMBO_MAX) * 0.25;
    const points = Math.round(base * mult);
    state.score += points;
    if (x !== undefined) floater(x, y, `+${points}`, mult > 1 ? '#ffd23d' : '#eef2ff', mult > 1 ? 18 : 15);
    return points;
  }
  function raiseCombo() {
    state.combo = Math.min(state.combo + 1, COMBO_MAX);
    state.comboTimer = COMBO_WINDOW;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  }

  function spawnEnemy() {
    const e = free(state.enemies);
    if (!e) return;
    const roll = random.next();
    let kind = KIND.drifter;
    if (state.wave >= WAVE.rusherFrom && roll > 0.82) kind = KIND.rusher;
    else if (state.wave >= WAVE.gunnerFrom && roll > 0.62) kind = KIND.gunner;
    else if (roll > 0.38) kind = KIND.weaver;
    const def = kind === KIND.gunner ? ENEMY.gunner : kind === KIND.rusher ? ENEMY.rusher : kind === KIND.weaver ? ENEMY.weaver : ENEMY.drifter;
    const speed = def.speed * waveSpeed() * random.range(0.9, 1.15);
    e.active = true;
    e.kind = kind;
    e.x = random.range(40, FIELD.width - 40);
    e.baseX = e.x;
    e.y = -30;
    e.hp = def.hp;
    e.radius = def.radius;
    e.score = def.score;
    e.t = 0;
    e.phase = random.range(0, Math.PI * 2);
    e.fireIn = random.range(1.2, 2.4);
    if (kind === KIND.rusher) {
      e.vx = 0;
      e.vy = speed;
    } else if (kind === KIND.gunner) {
      e.vx = random.pick([-70, 70]);
      e.vy = speed;
    } else {
      e.vx = 0;
      e.vy = speed;
    }
  }

  function dropPickup(x, y) {
    const p = free(state.pickups);
    if (!p) return;
    if (random.chance(POWERUP.powerChance)) {
      p.active = true;
      p.kind = 1;
      p.power = random.pick([POWER_KIND.spread, POWER_KIND.shield, POWER_KIND.bomb]);
      p.x = x;
      p.y = y;
      p.vy = 90;
      p.t = 0;
      return;
    }
    if (!random.chance(POWERUP.shardChance)) return;
    p.active = true;
    p.kind = 0;
    p.power = -1;
    p.x = x;
    p.y = y;
    p.vy = SHARD.speed * random.range(0.85, 1.2);
    p.t = 0;
  }

  function firePlayer() {
    const p = state.player;
    const spread = state.spreadTimer > 0;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const angle of angles) {
      const b = free(state.bullets);
      if (!b) break;
      b.active = true;
      b.x = p.x + Math.sin(angle) * 10;
      b.y = p.y - 18;
      b.vx = Math.sin(angle) * PLAYER.bulletSpeed;
      b.vy = -Math.cos(angle) * PLAYER.bulletSpeed;
      b.radius = 4;
    }
    p.fireIn = PLAYER.fireInterval;
    return EVENT_SHOOT;
  }

  function fireEnemy(e) {
    const b = free(state.enemyBullets);
    if (!b) return;
    const p = state.player;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 260 * waveSpeed();
    b.active = true;
    b.x = e.x;
    b.y = e.y + e.radius;
    b.vx = (dx / dist) * speed;
    b.vy = (dy / dist) * speed;
    b.radius = 6;
    e.fireIn = random.range(1.6, 2.6) / waveSpeed();
  }

  function killEnemy(e, award) {
    e.active = false;
    state.kills += 1;
    raiseCombo();
    const colors = ['#ff7a3d', '#c86bff', '#ff4d6d', '#ffd23d'];
    burst(e.x, e.y, colors[e.kind], e.kind === KIND.gunner ? 26 : 16, 260);
    state.shake = Math.max(state.shake, e.kind === KIND.gunner ? 7 : 4);
    if (e.kind === KIND.gunner) state.hitStop = 0.06;
    if (award) addScore(e.score, e.x, e.y);
    dropPickup(e.x, e.y);
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invulnerable > 0 || !p.alive) return 0;
    if (state.shield) {
      state.shield = false;
      p.invulnerable = 1.2;
      burst(p.x, p.y, '#5aa8ff', 24, 300);
      floater(p.x, p.y - 30, 'SHIELD DOWN', '#5aa8ff', 18);
      for (const b of state.enemyBullets) b.active = false;
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.spreadTimer = 0;
    p.invulnerable = PLAYER.invulnerable;
    state.shake = 12;
    burst(p.x, p.y, '#4ef3ff', 40, 380);
    for (const b of state.enemyBullets) b.active = false;
    if (state.lives <= 0) {
      p.alive = false;
      burst(p.x, p.y, '#4ef3ff', 70, 460);
      burst(p.x, p.y, '#ff4d6d', 40, 320);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function useBomb() {
    if (state.bombs <= 0 || !state.player.alive) return 0;
    state.bombs -= 1;
    for (const e of state.enemies) {
      if (e.active) killEnemy(e, true);
    }
    for (const b of state.enemyBullets) {
      if (b.active) {
        burst(b.x, b.y, '#ff5d7a', 2, 120);
        b.active = false;
      }
    }
    state.shake = 14;
    floater(state.player.x, state.player.y - 60, 'NOVA BOMB!', '#ff9d4d', 24);
    return EVENT_BOMB;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = LIVES;
    state.bombs = BOMBS_START;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.bestCombo = 0;
    state.kills = 0;
    state.grazes = 0;
    state.spreadTimer = 0;
    state.shield = false;
    state.shake = 0;
    state.bannerTimer = 0;
    state.bannerText = '';
    state.hitStop = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height - 80;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invulnerable = 0;
    state.player.fireIn = 0;
    state.player.alive = true;
    for (const list of [state.enemies, state.bullets, state.enemyBullets, state.pickups, state.particles, state.floaters]) {
      for (const item of list) item.active = false;
    }
    spawnIn = 1.2;
    spawnBudget = 0;
    waveActive = false;
    startWave();
  }

  /**
   * Advance the world one fixed step.
   * `steer` is {x, y} in -1..1 (keyboard) or a pointer target {px, py} when `pointer` is true.
   * `bomb` drops a nova bomb; `attract` (title screen) runs the demo sky without a player.
   * Returns EVENT_* flags.
   */
  function step(dt, steer, bomb, attract) {
    let events = 0;
    state.time += dt;
    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return 0;
    }
    const p = state.player;

    // Starfield always drifts, even on the title screen.
    for (const s of state.stars) {
      s.y += (18 + s.layer * 26) * dt;
      s.twinkle += dt * 3;
      if (s.y > FIELD.height + 4) {
        s.y = -4;
        s.x = random.range(0, FIELD.width);
      }
    }
    for (const part of state.particles) {
      if (!part.active) continue;
      part.life -= dt;
      if (part.life <= 0) {
        part.active = false;
        continue;
      }
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vx *= 0.98;
      part.vy *= 0.98;
    }
    for (const f of state.floaters) {
      if (!f.active) continue;
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) f.active = false;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.spreadTimer > 0) state.spreadTimer -= dt;

    if (attract) {
      // Title demo: a few drifters sail down and fade, no player, no bullets.
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawnIn = 1.1;
        const e = free(state.enemies);
        if (e) {
          e.active = true;
          e.kind = random.pick([KIND.drifter, KIND.weaver]);
          e.x = random.range(40, FIELD.width - 40);
          e.baseX = e.x;
          e.y = -30;
          e.hp = 1;
          e.radius = 15;
          e.score = 0;
          e.t = 0;
          e.phase = random.range(0, Math.PI * 2);
          e.vx = 0;
          e.vy = 110;
        }
      }
      for (const e of state.enemies) {
        if (!e.active) continue;
        e.t += dt;
        e.y += e.vy * dt;
        if (e.kind === KIND.weaver) e.x = e.baseX + Math.sin(e.t * 2.4 + e.phase) * 70;
        if (e.y > FIELD.height + 40) e.active = false;
      }
      return 0;
    }

    if (!p.alive) return 0;

    // Steering: keys move at full speed; the pointer pulls the ship toward it.
    if (steer.pointer) {
      const dx = steer.px - p.x;
      const dy = steer.py - p.y;
      const dist = Math.hypot(dx, dy);
      const maxStep = PLAYER.speed * 1.35 * dt;
      if (dist > 2) {
        const move = Math.min(dist, maxStep);
        p.x += (dx / dist) * move;
        p.y += (dy / dist) * move;
        p.thrust = Math.min(1, dist / 120);
      } else p.thrust = 0;
    } else {
      p.x += steer.x * PLAYER.speed * dt;
      p.y += steer.y * PLAYER.speed * dt;
      p.thrust = steer.x !== 0 || steer.y !== 0 ? 1 : 0;
    }
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x));
    p.y = Math.min(FIELD.height - PLAYER.radius - 8, Math.max(PLAYER.topMargin, p.y));
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // Autofire never stops: the fun is in dodging, not in holding a button.
    p.fireIn -= dt;
    if (p.fireIn <= 0) events |= firePlayer();

    if (bomb) events |= useBomb();

    // Wave machine: spend the budget, then wait for a clear sky to advance.
    if (waveActive) {
      spawnIn -= dt;
      if (spawnBudget > 0 && spawnIn <= 0) {
        spawnIn = waveInterval() * random.range(0.75, 1.25);
        // Later waves arrive in bursts, not one by one: the sky stays busy.
        const burst = 1 + Math.min(2, Math.floor(state.wave / 2));
        for (let k = 0; k < burst && spawnBudget > 0; k += 1) {
          spawnBudget -= 1;
          spawnEnemy();
        }
      }
      if (spawnBudget <= 0 && aliveEnemies() === 0) {
        waveActive = false;
        state.wave += 1;
        if (state.bombs < BOMBS_MAX) state.bombs += 1;
        addScore(250 * state.wave);
        state.bannerText = `WAVE ${state.wave - 1} CLEAR  +${250 * state.wave}`;
        state.bannerTimer = 1.8;
        events |= EVENT_WAVE;
        startWave();
      }
    }

    // Enemies move, weave, hover and shoot.
    for (const e of state.enemies) {
      if (!e.active) continue;
      e.t += dt;
      if (e.kind === KIND.weaver) {
        e.y += e.vy * dt;
        e.x = e.baseX + Math.sin(e.t * 2.6 + e.phase) * 80;
      } else if (e.kind === KIND.gunner) {
        if (e.y < 130) e.y += e.vy * dt;
        else {
          e.x += e.vx * dt;
          if (e.x < 50 || e.x > FIELD.width - 50) e.vx = -e.vx;
          e.fireIn -= dt;
          if (e.fireIn <= 0 && e.y < p.y) fireEnemy(e);
        }
      } else if (e.kind === KIND.rusher) {
        // Locks onto the player's x as it dives, then keeps falling.
        const dx = p.x - e.x;
        e.x += Math.max(-1, Math.min(1, dx * 2.2)) * 190 * dt;
        e.y += e.vy * dt;
      } else {
        e.y += e.vy * dt;
      }
      if (e.y > FIELD.height + 50) e.active = false;
      // Ramming the ship hurts both.
      if (p.alive && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + PLAYER.radius - 2) {
        killEnemy(e, false);
        events |= hurtPlayer();
      }
    }

    // Player bullets fly up and shred enemies.
    for (const b of state.bullets) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > FIELD.width + 20) {
        b.active = false;
        continue;
      }
      for (const e of state.enemies) {
        if (!e.active) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius) {
          b.active = false;
          e.hp -= 1;
          burst(b.x, b.y, '#b8f6ff', 3, 140);
          if (e.hp <= 0) killEnemy(e, true);
          break;
        }
      }
    }

    // Enemy bullets fall; a near miss is a graze worth points and combo.
    for (const b of state.enemyBullets) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > FIELD.height + 20 || b.x < -20 || b.x > FIELD.width + 20) {
        b.active = false;
        continue;
      }
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (p.alive && d < PLAYER.radius + b.radius) {
        b.active = false;
        events |= hurtPlayer();
      } else if (p.alive && !b.grazed && d < GRAZE_RADIUS + b.radius) {
        b.grazed = true;
        state.grazes += 1;
        raiseCombo();
        addScore(GRAZE_POINTS, b.x, b.y - 10);
      }
    }

    // Pickups drift down and are collected on touch.
    for (const pk of state.pickups) {
      if (!pk.active) continue;
      pk.t += dt;
      pk.y += pk.vy * dt;
      pk.x += Math.sin(pk.t * 3) * 12 * dt;
      if (pk.y > FIELD.height + 20) {
        pk.active = false;
        continue;
      }
      if (p.alive && Math.hypot(pk.x - p.x, pk.y - p.y) < PLAYER.radius + 16) {
        pk.active = false;
        if (pk.kind === 0) {
          addScore(SHARD.points, pk.x, pk.y);
          burst(pk.x, pk.y, '#ffe45e', 6, 160);
          events |= EVENT_POWER;
        } else if (pk.power === POWER_KIND.spread) {
          state.spreadTimer = POWERUP.spreadSeconds;
          floater(p.x, p.y - 34, 'SPREAD SHOT!', '#4dff9d', 20);
          events |= EVENT_POWER;
        } else if (pk.power === POWER_KIND.shield) {
          state.shield = true;
          floater(p.x, p.y - 34, 'SHIELD UP!', '#5aa8ff', 20);
          events |= EVENT_POWER;
        } else {
          if (state.bombs < BOMBS_MAX) state.bombs += 1;
          floater(p.x, p.y - 34, 'BOMB +1', '#ff9d4d', 20);
          events |= EVENT_POWER;
        }
      }
    }

    return events;
  }

  reset();
  return { state, step, reset, useBomb, KIND, POWER_KIND };
}
