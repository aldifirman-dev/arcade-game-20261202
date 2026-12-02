import {
  FISH_SPEED, GOLD_VALUE, HEIGHT, MAX_ENERGY, MOTE_VALUE, PULSE_COOLDOWN,
  PULSE_COST, PULSE_RADIUS, SHADOW_TYPES, STEP, WAVE_GAP, WIDTH,
} from './config.js';
import { createRandom } from './random.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(seed = 1) {
  const rng = createRandom(seed);
  const game = {
    rng, screen: 'title', time: 0, score: 0, best: 0, wave: 1, lives: 3,
    motesCollected: 0, fish: null, shadows: [], motes: [], particles: [],
    pulse: null, cooldown: 0, energy: 72, waveTimer: 0, waveClearTimer: 0,
    spawnQueue: [], spawnTimer: 0, muted: false, elapsed: 0, lastScore: 0,
  };
  resetGame(game);
  game.screen = 'title';
  return game;
}

export function resetGame(game) {
  game.time = 0;
  game.score = 0;
  game.wave = 1;
  game.lives = 3;
  game.motesCollected = 0;
  game.fish = { x: WIDTH / 2, y: HEIGHT / 2, vx: 0, vy: 0, facing: 1, invulnerable: 0, pulseGlow: 0 };
  game.shadows = [];
  game.motes = [];
  game.particles = [];
  game.pulse = null;
  game.cooldown = 0;
  game.energy = 72;
  game.waveTimer = 0;
  game.waveClearTimer = 0;
  game.spawnQueue = [];
  game.spawnTimer = 0;
  game.elapsed = 0;
  queueWave(game);
}

function queueWave(game) {
  const amount = Math.min(5 + game.wave * 2, 27);
  game.spawnQueue = [];
  for (let i = 0; i < amount; i += 1) {
    let type = 'drifter';
    const roll = game.rng.next();
    if (game.wave >= 3 && roll > 0.82) type = 'splitter';
    else if (game.wave >= 2 && roll > 0.56) type = 'chaser';
    game.spawnQueue.push(type);
  }
  game.spawnTimer = 0.65;
}

export function startGame(game) {
  resetGame(game);
  game.screen = 'play';
}

export function gameOver(game) {
  game.screen = 'end';
  game.pulse = null;
  game.best = Math.max(game.best, game.score);
}

export function spawnShadow(game, type) {
  const edge = game.rng.integer(0, 3);
  const margin = 30;
  const x = edge === 0 ? -margin : edge === 1 ? WIDTH + margin : game.rng.range(0, WIDTH);
  const y = edge === 2 ? -margin : edge === 3 ? HEIGHT + margin : game.rng.range(0, HEIGHT);
  const stats = SHADOW_TYPES[type];
  const shadow = {
    type, x, y, vx: 0, vy: 0, radius: stats.radius,
    speed: stats.speed * (1 + Math.min(game.wave - 1, 10) * 0.055),
    hp: stats.hp, age: 0, phase: game.rng.range(0, Math.PI * 2),
  };
  game.shadows.push(shadow);
  return shadow;
}

function spawnMote(game, x = game.rng.range(100, WIDTH - 100), y = game.rng.range(120, HEIGHT - 100), gold = false) {
  game.motes.push({
    x, y, gold, radius: gold ? 10 : 7, phase: game.rng.range(0, Math.PI * 2),
    vx: game.rng.range(-12, 12), vy: game.rng.range(-12, 12), life: 15,
  });
}

function burst(game, x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = game.rng.range(0, Math.PI * 2);
    const speed = game.rng.range(28, 145);
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: game.rng.range(0.35, 0.9), maxLife: 0.9, radius: game.rng.range(1.5, 4), color,
    });
  }
}

export function firePulse(game) {
  if (game.screen !== 'play' || game.cooldown > 0 || game.energy < PULSE_COST) return false;
  game.energy -= PULSE_COST;
  game.cooldown = PULSE_COOLDOWN;
  game.pulse = { x: game.fish.x, y: game.fish.y, radius: 0, life: 0.42 };
  game.fish.pulseGlow = 0.55;
  burst(game, game.fish.x, game.fish.y, '#7fffee', 18);
  return true;
}

function spawnShadowAt(game, type, x, y) {
  const stats = SHADOW_TYPES[type];
  const shadow = {
    type, x, y, vx: 0, vy: 0, radius: stats.radius,
    speed: stats.speed * (1 + Math.min(game.wave - 1, 10) * 0.04),
    hp: stats.hp, age: 0, phase: game.rng.range(0, Math.PI * 2),
  };
  game.shadows.push(shadow);
  return shadow;
}

export function collectMote(game, mote) {
  game.score += mote.gold ? GOLD_VALUE : MOTE_VALUE;
  game.motesCollected += 1;
  game.energy = Math.min(MAX_ENERGY, game.energy + (mote.gold ? 35 : 22));
  if (mote.gold) game.energy = Math.min(MAX_ENERGY, game.energy + 15);
  burst(game, mote.x, mote.y, mote.gold ? '#ffd777' : '#83fff0', 9);
}

export function fishHit(game) {
  if (game.fish.invulnerable > 0 || game.screen !== 'play') return false;
  game.lives -= 1;
  game.fish.invulnerable = 1.65;
  game.energy = Math.max(0, game.energy - 15);
  burst(game, game.fish.x, game.fish.y, '#ff669f', 22);
  if (game.lives <= 0) gameOver(game);
  return true;
}

function waveCleared(game) {
  game.score += 250;
  game.waveClearTimer = 2.1;
  game.wave += 1;
  game.waveTimer = WAVE_GAP;
}

function updateFish(game, input, dt) {
  const fish = game.fish;
  let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(x, y) || 1;
  x /= length;
  y /= length;
  fish.vx = x * FISH_SPEED;
  fish.vy = y * FISH_SPEED;
  fish.x = clamp(fish.x + fish.vx * dt, 28, WIDTH - 28);
  fish.y = clamp(fish.y + fish.vy * dt, 80, HEIGHT - 34);
  if (x !== 0) fish.facing = Math.sign(x);
  fish.invulnerable = Math.max(0, fish.invulnerable - dt);
  fish.pulseGlow = Math.max(0, fish.pulseGlow - dt);
}

function updateShadows(game, dt) {
  for (const shadow of game.shadows) {
    shadow.age += dt;
    shadow.phase += dt * (shadow.type === 'chaser' ? 3.2 : 1.4);
    const target = shadow.type === 'chaser' || shadow.type === 'shard'
      ? game.fish : { x: WIDTH / 2, y: HEIGHT / 2 };
    const dx = target.x - shadow.x;
    const dy = target.y - shadow.y;
    const length = Math.hypot(dx, dy) || 1;
    const sway = Math.sin(shadow.phase) * 0.22;
    shadow.vx += ((dx / length + sway) * shadow.speed - shadow.vx) * Math.min(1, dt * 2.4);
    shadow.vy += ((dy / length - sway) * shadow.speed - shadow.vy) * Math.min(1, dt * 2.4);
    shadow.x += shadow.vx * dt;
    shadow.y += shadow.vy * dt;
    if (distance(shadow, game.fish) < shadow.radius + 13) fishHit(game);
  }
}

function updateMotes(game, dt) {
  for (let i = game.motes.length - 1; i >= 0; i -= 1) {
    const mote = game.motes[i];
    mote.phase += dt * 2;
    mote.life -= dt;
    mote.x += mote.vx * dt + Math.sin(mote.phase) * 3 * dt;
    mote.y += mote.vy * dt + Math.cos(mote.phase * 0.7) * 3 * dt;
    if (distance(mote, game.fish) < mote.radius + 16) {
      collectMote(game, mote);
      game.motes.splice(i, 1);
    } else if (mote.life <= 0) game.motes.splice(i, 1);
  }
  if (game.rng.next() < dt * 0.18) spawnMote(game);
  if (game.rng.next() < dt * (0.008 + game.wave * 0.001)) spawnMote(game, undefined, undefined, true);
}

function updateEffects(game, dt) {
  if (game.pulse) {
    game.pulse.life -= dt;
    game.pulse.radius = PULSE_RADIUS * (1 - game.pulse.life / 0.42);
    const survivors = [];
    const spawned = [];
    for (const shadow of game.shadows) {
      if (distance(game.pulse, shadow) <= game.pulse.radius + shadow.radius) {
        if (shadow.type === 'splitter') {
          spawned.push(spawnShadowAt(game, 'shard', shadow.x - 12, shadow.y + 7));
          spawned.push(spawnShadowAt(game, 'shard', shadow.x + 12, shadow.y - 7));
        } else {
          game.score += SHADOW_TYPES[shadow.type].score;
          if (game.rng.next() < 0.3) spawnMote(game, shadow.x, shadow.y, false);
        }
        burst(game, shadow.x, shadow.y, SHADOW_TYPES[shadow.type].color, 10);
      } else survivors.push(shadow);
    }
    game.shadows = survivors.concat(spawned);
    if (game.pulse.life <= 0) game.pulse = null;
  }
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const p = game.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.97;
    p.vy *= 0.97;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}

export function stepGame(game, input, dt = STEP) {
  if (game.screen !== 'play') return;
  game.time += dt;
  game.elapsed += dt;
  game.cooldown = Math.max(0, game.cooldown - dt);
  game.waveClearTimer = Math.max(0, game.waveClearTimer - dt);
  updateFish(game, input, dt);
  if (input.pulse) firePulse(game);
  updateShadows(game, dt);
  updateMotes(game, dt);
  updateEffects(game, dt);
  if (game.spawnQueue.length > 0) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnShadow(game, game.spawnQueue.shift());
      game.spawnTimer = Math.max(0.36, 1.15 - game.wave * 0.045);
    }
  } else if (game.shadows.length === 0 && game.waveTimer <= 0) {
    waveCleared(game);
  }
  if (game.waveTimer > 0) {
    game.waveTimer -= dt;
    if (game.waveTimer <= 0 && game.screen === 'play') queueWave(game);
  }
  game.best = Math.max(game.best, game.score);
}

export function addMote(game, x, y, gold = false) {
  spawnMote(game, x, y, gold);
}
