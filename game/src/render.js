// Every pixel of NOVA DRIFT is drawn here, on one canvas: the parallax starfield and
// nebulae, the vector ships and enemies (no image assets at all), the HUD with the
// score on top, lives and bombs in the top-left corner and the wave in the top-right,
// and the title, pause and game-over screens.

import { FIELD, FONT, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const ENEMY_COLORS = ['#ff7a3d', '#c86bff', '#ff4d6d', '#ffd23d'];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShip(ctx, x, y, blink, shield) {
  ctx.save();
  ctx.translate(x, y);
  if (shield) {
    ctx.strokeStyle = 'rgba(90,168,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (blink) ctx.globalAlpha = 0.35 + 0.3 * Math.sin(performance.now() / 60);
  // Hull: a swept dart with glowing edges.
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  // Engine flame.
  const flame = 10 + Math.random() * 8;
  ctx.fillStyle = '#ff9d4d';
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = ENEMY_COLORS[e.kind];
  ctx.shadowBlur = 12;
  ctx.fillStyle = ENEMY_COLORS[e.kind];
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  if (e.kind === 0) {
    // Drifter: a blunt triangle, nose down.
    ctx.beginPath();
    ctx.moveTo(0, e.radius);
    ctx.lineTo(e.radius, -e.radius * 0.6);
    ctx.lineTo(-e.radius, -e.radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 1) {
    // Weaver: a spinning diamond.
    ctx.rotate(Math.sin(e.t * 2) * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 2) {
    // Gunner: a hexagon with a barrel and a health ring.
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2b0a12';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rusher: a slim dart, nose down, fast and bright.
    ctx.beginPath();
    ctx.moveTo(0, e.radius + 4);
    ctx.lineTo(e.radius * 0.7, -e.radius);
    ctx.lineTo(0, -e.radius * 0.4);
    ctx.lineTo(-e.radius * 0.7, -e.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPickup(ctx, pk) {
  ctx.save();
  ctx.translate(pk.x, pk.y);
  const bob = Math.sin(pk.t * 4) * 2;
  ctx.translate(0, bob);
  if (pk.kind === 0) {
    // Star shard: a four-point star.
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI / 4) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 11 : 4.5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    const colors = ['#4dff9d', '#5aa8ff', '#ff9d4d'];
    const labels = ['S', 'H', 'B'];
    ctx.shadowColor = colors[pk.power];
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#0d1330';
    ctx.strokeStyle = colors[pk.power];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[pk.power];
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[pk.power], 0, 1);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform((canvas.width / FIELD.width), 0, 0, (canvas.height / FIELD.height), 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.spaceTop);
    grad.addColorStop(0.6, PALETTE.backdrop);
    grad.addColorStop(1, PALETTE.spaceBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, painted as radial glows.
    for (const [nx, ny, nr, color] of [
      [980, 150, 260, 'rgba(27,42,107,0.55)'],
      [220, 520, 300, 'rgba(75,17,96,0.5)'],
    ]) {
      const neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      neb.addColorStop(0, color);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    for (const s of state.stars) {
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(s.twinkle));
      ctx.fillStyle = s.layer === 2 ? `rgba(255,255,255,${alpha})` : `rgba(160,190,255,${alpha * 0.8})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
  }

  function drawHud(state, best) {
    // Top bar: a dim panel so the numbers stay readable over the action.
    ctx.fillStyle = 'rgba(7,10,24,0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 64, FIELD.width, 2);

    // Lives + bombs, top-left corner.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('SHIPS', 18, 20);
    for (let i = 0; i < state.lives; i += 1) {
      ctx.save();
      ctx.translate(30 + i * 26, 42);
      ctx.scale(0.55, 0.55);
      ctx.fillStyle = PALETTE.player;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(13, 12);
      ctx.lineTo(0, 8);
      ctx.lineTo(-13, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('BOMBS', 18, 60 - 2);
    for (let i = 0; i < state.bombs; i += 1) {
      ctx.fillStyle = '#ff9d4d';
      ctx.beginPath();
      ctx.arc(112 + i * 18, 56, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Score, dead centre at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 20);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 50);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 62);

    // Wave, top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 18, 20);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 18, 50);

    // Combo meter under the score, only while a chain is alive.
    if (state.combo >= 2) {
      const w = 160;
      const frac = state.comboTimer / 2.5;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(`COMBO x${(1 + state.combo * 0.25).toFixed(2)}`, FIELD.width / 2, 88);
      ctx.fillStyle = 'rgba(255,210,61,0.25)';
      ctx.fillRect(FIELD.width / 2 - w / 2, 94, w, 5);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(FIELD.width / 2 - w / 2, 94, w * frac, 5);
    }

    // Active power-ups, bottom-left.
    let py = FIELD.height - 18;
    ctx.textAlign = 'left';
    if (state.spreadTimer > 0) {
      ctx.fillStyle = '#4dff9d';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(`SPREAD ${Math.ceil(state.spreadTimer)}s`, 18, py);
      py -= 20;
    }
    if (state.shield) {
      ctx.fillStyle = '#5aa8ff';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('SHIELD READY', 18, py);
    }
  }

  function drawEntities(state) {
    for (const pk of state.pickups) if (pk.active) drawPickup(ctx, pk);
    for (const e of state.enemies) if (e.active) drawEnemy(ctx, e);
    // Player bullets: glowing capsules.
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 8;
    ctx.fillStyle = PALETTE.bullet;
    for (const b of state.bullets) {
      if (!b.active) continue;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Enemy bullets: pulsing red orbs.
    for (const b of state.enemyBullets) {
      if (!b.active) continue;
      const pulse = 5 + Math.sin(state.time * 10 + b.x) * 1.5;
      ctx.shadowColor = PALETTE.enemyBullet;
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Particles.
    for (const part of state.particles) {
      if (!part.active) continue;
      ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
      ctx.fillStyle = part.color;
      ctx.fillRect(part.x - part.size / 2, part.y - part.size / 2, part.size, part.size);
    }
    ctx.globalAlpha = 1;
    // The ship, blinking while invulnerable.
    const p = state.player;
    if (p.alive) drawShip(ctx, p.x, p.y, p.invulnerable > 0, state.shield);
    // Floating score text.
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      if (!f.active) continue;
      ctx.globalAlpha = Math.min(1, f.life / 0.4);
      ctx.fillStyle = f.color;
      ctx.font = `bold ${f.size}px ${FONT}`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (state.bannerTimer <= 0) return;
    const alpha = Math.min(1, state.bannerTimer / 0.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText(state.bannerText, FIELD.width / 2, FIELD.height / 2 - 40);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(7,10,24,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#4ef3ff';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#4ef3ff';
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText('NOVA', FIELD.width / 2, 250);
    ctx.fillStyle = '#ffd23d';
    ctx.shadowColor = '#ffd23d';
    ctx.fillText('DRIFT', FIELD.width / 2, 340);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('A neon arcade shooter — blast the swarm, chain the combo, graze the fire.', FIELD.width / 2, 392);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('ARROWS / WASD or MOUSE to fly  •  autofire is always on', FIELD.width / 2, 440);
    ctx.fillText('SPACE or CLICK: nova bomb  •  P: pause  •  M: mute', FIELD.width / 2, 468);
    ctx.fillText('Graze enemy bullets for bonus points — danger pays.', FIELD.width / 2, 496);
    // A gentle pulse, never a blink-off: the prompt must read in a screenshot.
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(state.time * 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', FIELD.width / 2, 566);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `16px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 606);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,10,24,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, FIELD.height / 2 + 40);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7,10,24,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 72px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 372);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  •  ${state.kills} SHIPS DOWN  •  BEST COMBO x${state.bestCombo}  •  ${state.grazes} GRAZES`, FIELD.width / 2, 420);
    if (state.score >= best && state.score > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 462);
    } else {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText(`BEST ${best}`, FIELD.width / 2, 462);
    }
    // A gentle pulse, never a blink-off: the prompt must read in a screenshot.
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(state.time * 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, 530);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(state);
    if (screen === SCREEN_TITLE) {
      drawEntities(state);
      drawTitle(state, best);
    } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawEntities(state);
      drawHud(state, best);
      drawBanner(state);
      if (screen === SCREEN_PAUSED) drawPaused();
    } else {
      drawEntities(state);
      drawHud(state, best);
      drawOver(state, best);
    }
    ctx.restore();
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
