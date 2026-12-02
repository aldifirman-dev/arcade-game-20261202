import { STEP, WIDTH, HEIGHT } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { fitCanvas, pointerToGame, render } from './render.js';
import { stageShot } from './shots.js';
import { createGame, firePulse, startGame, stepGame } from './state.js';

const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const ctx = canvas.getContext('2d', { alpha: false });
const query = new URLSearchParams(location.search);
const shot = query.get('shot');
let seed = Number.parseInt(query.get('seed') ?? '1', 10);
if (!Number.isFinite(seed)) seed = 1;
const game = shot ? stageShot(shot, seed) : createGame(seed);
const audio = createAudio();
let layout = { scale: 1, x: 0, y: 0 };
let accumulator = 0;
let lastFrame = 0;
let announcement = '';
let savedBest = 0;

if (!shot) {
  try {
    savedBest = Number(localStorage.getItem('glowfin-best')) || 0;
    game.best = Math.max(game.best, savedBest);
  } catch { /* Local storage may be unavailable in private browsing. */ }
}

function announce(message) {
  if (message !== announcement) {
    announcement = message;
    status.textContent = message;
  }
}

function saveBest() {
  game.best = Math.max(game.best, game.score);
  if (game.score <= savedBest) return;
  savedBest = game.score;
  try { localStorage.setItem('glowfin-best', String(savedBest)); } catch { /* Storage is optional. */ }
}

function onAction(action, event) {
  if (action === 'click') {
    audio.unlock();
    const point = pointerToGame(event, canvas, layout);
    if (game.screen === 'title') {
      startGame(game);
      announce('The reef is under attack.');
    } else if (game.screen === 'end' && point.x >= WIDTH / 2 - 150 && point.x <= WIDTH / 2 + 150 && point.y >= 520 && point.y <= 600) {
      startGame(game);
      announce('A new reef defense begins.');
    }
    return;
  }
  if (action === 'start' && game.screen === 'title') {
    audio.unlock();
    startGame(game);
    announce('The reef is under attack.');
  } else if (action === 'pulse') {
    if (game.screen === 'title') {
      audio.unlock();
      startGame(game);
      announce('The reef is under attack.');
    } else if (firePulse(game)) audio.pulse();
  } else if (action === 'pause' && (game.screen === 'play' || game.screen === 'paused')) {
    game.screen = game.screen === 'play' ? 'paused' : 'play';
    announce(game.screen === 'paused' ? 'Paused. Press P to continue.' : 'The reef defense continues.');
  } else if (action === 'mute') {
    const muted = audio.toggleMute();
    game.muted = muted;
    announce(muted ? 'Sound muted.' : 'Sound on.');
  } else if (action === 'restart' && game.screen !== 'title') {
    startGame(game);
    audio.unlock();
    announce('A new reef defense begins.');
  }
}

const controls = createInput(canvas, onAction);
window.addEventListener('resize', () => { layout = fitCanvas(canvas, ctx); });
layout = fitCanvas(canvas, ctx);

function frame(timestamp) {
  const now = timestamp / 1000;
  const elapsed = lastFrame ? Math.min(0.05, now - lastFrame) : 0;
  lastFrame = now;
  if (game.screen === 'play' && !shot) {
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      const beforeLives = game.lives;
      const beforeScore = game.score;
      const beforeEnergy = game.energy;
      stepGame(game, controls.state, STEP);
      if (game.lives < beforeLives) audio.hit();
      if (game.score > beforeScore) audio.pickup(game.energy > beforeEnergy);
      saveBest();
      accumulator -= STEP;
      steps += 1;
    }
  } else accumulator = 0;
  if (game.screen === 'title' && !shot) {
    game.time += elapsed;
    announce(`GLOWFIN. Best score ${game.best}. Press Space or click to start.`);
  } else if (game.screen === 'end' && !shot) {
    game.time += elapsed;
    announce(`The light fades. Score ${game.score}. Wave ${game.wave} reached. Press R to play again.`);
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}

if (shot) announce(`Screenshot scene: ${shot}.`);
else announce('GLOWFIN. Press Space or click to start.');
requestAnimationFrame(frame);
