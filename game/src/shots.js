import { HEIGHT, WIDTH } from './config.js';
import { createGame, firePulse, spawnShadow, startGame, stepGame } from './state.js';

function nearestMote(game) {
  let best = null;
  let bestDistance = Infinity;
  for (const mote of game.motes) {
    const distance = Math.hypot(mote.x - game.fish.x, mote.y - game.fish.y);
    if (distance < bestDistance) { best = mote; bestDistance = distance; }
  }
  return best;
}

function pilot(game, mode, frame) {
  const input = { up: false, down: false, left: false, right: false, pulse: false };
  const mote = nearestMote(game);
  let targetX = mote?.x ?? WIDTH / 2 + Math.sin(frame * 0.013) * 190;
  let targetY = mote?.y ?? HEIGHT / 2 + Math.cos(frame * 0.017) * 135;
  const threat = game.shadows.reduce((closest, shadow) => {
    const d = Math.hypot(shadow.x - game.fish.x, shadow.y - game.fish.y);
    return d < closest.distance ? { shadow, distance: d } : closest;
  }, { shadow: null, distance: Infinity });
  if (mode === 'chase' && threat.shadow && threat.distance < 230) {
    targetX = game.fish.x + (game.fish.x - threat.shadow.x) * 0.15;
    targetY = game.fish.y + (game.fish.y - threat.shadow.y) * 0.15;
  }
  const dx = targetX - game.fish.x;
  const dy = targetY - game.fish.y;
  input.right = dx > 22;
  input.left = dx < -22;
  input.down = dy > 22;
  input.up = dy < -22;
  if (mode !== 'end' && threat.distance < (mode === 'chase' ? 132 : 145)) input.pulse = true;
  if (mode === 'end') {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.pulse = false;
  }
  return input;
}

function advance(game, mode, seconds) {
  startGame(game);
  const frames = Math.round(seconds * 60);
  for (let frame = 0; frame < frames && game.screen === 'play'; frame += 1) {
    const input = pilot(game, mode, frame);
    stepGame(game, input, 1 / 60);
  }
  return game;
}

export function stageShot(name, seed = 1) {
  const game = createGame(seed);
  if (name === 'start') {
    game.time = 4.6;
    return game;
  }
  if (name === 'play') {
    advance(game, 'play', 23);
    if (game.screen === 'play') {
      game.energy = 100;
      firePulse(game);
      for (let i = 0; i < 4; i += 1) stepGame(game, { up: false, down: false, left: false, right: false, pulse: false }, 1 / 60);
    }
    return game;
  }
  if (name === 'chase') {
    advance(game, 'chase', 16);
    if (game.screen === 'end') {
      startGame(game);
      advance(game, 'chase', 9);
    }
    if (game.screen === 'play') {
      const chaser = spawnShadow(game, 'chaser');
      chaser.x = game.fish.x + 57;
      chaser.y = game.fish.y - 7;
      chaser.vx = -chaser.speed;
      game.energy = 100;
      firePulse(game);
      for (let i = 0; i < 3; i += 1) stepGame(game, { up: false, down: false, left: false, right: false, pulse: false }, 1 / 60);
    }
    return game;
  }
  if (name === 'end') {
    advance(game, 'play', 75);
    if (game.screen !== 'end') {
      // The unsteered fish remains inside the live arena while the real wave rules play out.
      for (let frame = 0; frame < 60 * 80 && game.screen === 'play'; frame += 1) {
        stepGame(game, { up: false, down: false, left: false, right: false, pulse: false }, 1 / 60);
      }
    }
    if (game.screen !== 'end') {
      for (let frame = 0; frame < 60 * 12 && game.screen === 'play'; frame += 1) {
        if (game.shadows.length < 3) {
          while (game.shadows.length < 3) spawnShadow(game, 'drifter');
        }
        for (const shadow of game.shadows) {
          shadow.x = game.fish.x + 8;
          shadow.y = game.fish.y;
        }
        stepGame(game, { up: false, down: false, left: false, right: false, pulse: false }, 1 / 60);
      }
    }
    return game;
  }
  game.time = 4.6;
  return game;
}
