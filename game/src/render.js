import { HEIGHT, WIDTH } from './config.js';

const TAU = Math.PI * 2;
const COLORS = {
  ink: '#070b20', aqua: '#8affef', cyan: '#4de9e5',
  pink: '#ff5cb5', gold: '#ffd77d', pale: '#e7fff9',
};

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#0c1030');
  sky.addColorStop(0.52, '#101333');
  sky.addColorStop(1, '#080d25');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const halo = ctx.createRadialGradient(WIDTH * 0.51, HEIGHT * 0.5, 15, WIDTH * 0.51, HEIGHT * 0.5, 530);
  halo.addColorStop(0, 'rgba(25,92,118,0.22)');
  halo.addColorStop(0.55, 'rgba(35,47,105,0.13)');
  halo.addColorStop(1, 'rgba(4,7,23,0.1)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 72; i += 1) {
    const x = (i * 193 + 37) % WIDTH;
    const y = (i * 97 + 19) % HEIGHT;
    const flicker = 0.28 + 0.44 * (0.5 + 0.5 * Math.sin(time * 1.5 + i * 2.1));
    ctx.fillStyle = `rgba(130,234,232,${flicker})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 9 === 0 ? 1.7 : 0.9, 0, TAU);
    ctx.fill();
  }
  drawReef(ctx, time);
}

function drawReef(ctx, time) {
  const floor = ctx.createLinearGradient(0, 540, 0, 720);
  floor.addColorStop(0, 'rgba(13,38,61,0)');
  floor.addColorStop(1, 'rgba(12,33,52,0.7)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 520, WIDTH, 200);
  ctx.save();
  ctx.globalAlpha = 0.27;
  for (let side = 0; side < 2; side += 1) {
    const baseX = side === 0 ? 38 : WIDTH - 38;
    for (let branch = 0; branch < 7; branch += 1) {
      const x = baseX + (side ? -1 : 1) * branch * 12;
      const baseY = 704 - (branch % 3) * 9;
      const height = 90 + ((branch * 47 + side * 23) % 115);
      ctx.lineWidth = 3 + branch % 3;
      ctx.strokeStyle = branch % 2 ? '#f05da9' : '#52d9d4';
      glow(ctx, ctx.strokeStyle, 13);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.bezierCurveTo(x + Math.sin(time + branch) * 8, baseY - height * 0.42, x - 12, baseY - height * 0.62, x + Math.cos(branch * 3) * 9, baseY - height);
      ctx.stroke();
      for (let fork = 0; fork < 2; fork += 1) {
        const fy = baseY - height * (0.42 + fork * 0.2);
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.quadraticCurveTo(x + (side ? -1 : 1) * 12, fy - 12, x + (side ? -1 : 1) * (18 + fork * 7), fy - 24);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  const heart = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 4, WIDTH / 2, HEIGHT / 2, 140);
  heart.addColorStop(0, 'rgba(78,255,221,0.09)');
  heart.addColorStop(1, 'rgba(78,255,221,0)');
  ctx.fillStyle = heart;
  ctx.fillRect(WIDTH / 2 - 150, HEIGHT / 2 - 150, 300, 300);
  for (let i = 0; i < 8; i += 1) {
    const x = (i * 167 + 81) % WIDTH;
    const y = 520 + (i * 29) % 190;
    ctx.fillStyle = 'rgba(91,177,177,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + i % 4 * 3, 5 + i % 3 * 2, i, 0, TAU);
    ctx.fill();
  }
}

function drawMote(ctx, mote, time) {
  const bob = Math.sin(time * 2.4 + mote.phase) * 3;
  const color = mote.gold ? COLORS.gold : COLORS.aqua;
  const x = mote.x;
  const y = mote.y + bob;
  ctx.save();
  glow(ctx, color, mote.gold ? 24 : 18);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, mote.radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 2, y - 3, mote.radius * 0.34, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (mote.gold) {
    ctx.strokeStyle = 'rgba(255,221,131,0.7)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x, y, mote.radius + 7 + Math.sin(time * 3 + mote.phase) * 2, 0, TAU);
    ctx.stroke();
  }
}

function drawShadow(ctx, shadow, time) {
  const wobble = Math.sin(time * 4 + shadow.phase) * 3;
  const x = shadow.x + wobble;
  const y = shadow.y;
  const r = shadow.radius;
  const color = shadow.type === 'drifter' ? '#ba48d8' :
    shadow.type === 'chaser' ? '#ff4e98' :
      shadow.type === 'splitter' ? '#ff9955' : '#ff68c0';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.3 + shadow.phase) * 0.25);
  glow(ctx, color, shadow.type === 'chaser' ? 24 : 16);
  const gradient = ctx.createRadialGradient(-r * 0.22, -r * 0.25, 1, 0, 0, r * 1.3);
  gradient.addColorStop(0, 'rgba(255,178,240,0.97)');
  gradient.addColorStop(0.27, color);
  gradient.addColorStop(1, 'rgba(38,13,70,0.85)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-r * 0.75, -r * 0.15);
  ctx.quadraticCurveTo(-r * 0.95, -r, 0, -r * 0.95);
  ctx.quadraticCurveTo(r * 0.96, -r * 0.8, r * 0.72, 0);
  ctx.quadraticCurveTo(r * 0.5, r * 0.6, 0, r * 0.82);
  ctx.quadraticCurveTo(-r * 0.5, r * 0.68, -r * 0.75, -r * 0.15);
  ctx.fill();
  ctx.fillStyle = '#fff0ff';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(-r * 0.22, -r * 0.07, Math.max(1.7, r * 0.12), 0, TAU);
  ctx.arc(r * 0.22, -r * 0.07, Math.max(1.7, r * 0.12), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawFish(ctx, fish, time) {
  if (fish.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  const x = fish.x;
  const y = fish.y + Math.sin(time * 5) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fish.facing, 1);
  const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 105);
  aura.addColorStop(0, 'rgba(106,255,232,0.28)');
  aura.addColorStop(0.38, 'rgba(74,236,227,0.1)');
  aura.addColorStop(1, 'rgba(74,236,227,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, TAU);
  ctx.fill();
  const tailBeat = Math.sin(time * 13) * 4;
  ctx.fillStyle = '#39d7d0';
  glow(ctx, '#48f4e3', 17 + fish.pulseGlow * 18);
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.quadraticCurveTo(-24, -16 - tailBeat, -35, -11 - tailBeat);
  ctx.quadraticCurveTo(-32, 0, -38, 12 + tailBeat);
  ctx.quadraticCurveTo(-21, 14 + tailBeat, -10, 4);
  ctx.fill();
  const body = ctx.createLinearGradient(-18, -10, 20, 12);
  body.addColorStop(0, '#70ffec');
  body.addColorStop(0.5, '#35d5d7');
  body.addColorStop(1, '#40a9d8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#b7fff2';
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.quadraticCurveTo(8, -20, 16, -9);
  ctx.quadraticCurveTo(7, -7, -2, -8);
  ctx.fill();
  ctx.fillStyle = '#faffff';
  ctx.beginPath();
  ctx.arc(11, -3, 3.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#10234b';
  ctx.beginPath();
  ctx.arc(12, -3, 1.45, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (fish.invulnerable > 0) {
    ctx.strokeStyle = `rgba(124,255,239,${0.25 + 0.2 * Math.sin(time * 20)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, TAU);
    ctx.stroke();
  }
}

function drawEffects(ctx, game) {
  if (game.pulse) {
    const p = game.pulse;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 0.12) * 0.8;
    ctx.strokeStyle = '#a4fff2';
    ctx.lineWidth = 4;
    glow(ctx, '#63ffee', 26);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha *= 0.25;
    ctx.fillStyle = '#53ffe7';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const particle of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    glow(ctx, particle.color, 9);
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,27,0.55)';
  roundedRect(ctx, 22, 18, 188, 62, 18);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const x = 53 + i * 48;
    ctx.save();
    glow(ctx, i < game.lives ? '#ff669f' : '#50395b', i < game.lives ? 14 : 0);
    ctx.fillStyle = i < game.lives ? '#ff6b9f' : '#3a3150';
    ctx.beginPath();
    ctx.moveTo(x, 58);
    ctx.bezierCurveTo(x - 19, 44, x - 13, 30, x, 40);
    ctx.bezierCurveTo(x + 13, 30, x + 19, 44, x, 58);
    ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8ffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.letterSpacing = '3px';
  ctx.fillText('SCORE', WIDTH / 2, 30);
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.letterSpacing = '1px';
  ctx.shadowColor = '#55fff0';
  ctx.shadowBlur = 15;
  ctx.fillStyle = '#f2fffc';
  ctx.fillText(String(game.score).padStart(6, '0'), WIDTH / 2, 69);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(188,220,232,0.8)';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}`, WIDTH / 2, 89);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b8fff3';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.letterSpacing = '2px';
  ctx.fillText(`WAVE ${String(game.wave).padStart(2, '0')}`, WIDTH - 34, 48);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(225,245,249,0.78)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.letterSpacing = '1px';
  ctx.fillText('PULSE ENERGY', 30, HEIGHT - 54);
  roundedRect(ctx, 30, HEIGHT - 42, 206, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  const width = 206 * (game.energy / 100);
  if (width > 0) {
    roundedRect(ctx, 30, HEIGHT - 42, width, 12, 6);
    const bar = ctx.createLinearGradient(30, 0, 236, 0);
    bar.addColorStop(0, '#42d8dc');
    bar.addColorStop(1, '#a0fff0');
    ctx.fillStyle = bar;
    glow(ctx, '#64fff0', 13);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.textAlign = 'right';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(221,240,245,0.7)';
  ctx.fillText('WASD / ARROWS MOVE   •   SPACE / CLICK PULSE   •   P PAUSE   •   M MUTE', WIDTH - 26, HEIGHT - 32);
  ctx.restore();
}

function drawWordmark(ctx, subtitle = 'LAST LIGHT OF THE REEF') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.letterSpacing = '8px';
  ctx.fillStyle = '#c9fff5';
  glow(ctx, '#52fff0', 27);
  ctx.fillText('GLOWFIN', WIDTH / 2, 245);
  ctx.shadowBlur = 0;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillStyle = '#8edddf';
  ctx.fillText(subtitle, WIDTH / 2, 278);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4,7,24,0.35)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawFish(ctx, game.fish, game.time);
  drawWordmark(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2fffb';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('The reef is going dark. You are its last light.', WIDTH / 2, 341);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = '#91fff0';
  glow(ctx, '#55ffe8', 13);
  ctx.fillText('PRESS SPACE OR CLICK TO START', WIDTH / 2, 421);
  ctx.shadowBlur = 0;
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(221,239,245,0.83)';
  ctx.fillText('WASD / ARROWS  MOVE     •     SPACE / CLICK  LIGHT PULSE', WIDTH / 2, 475);
  ctx.fillText('P  PAUSE     •     M  MUTE     •     R  RESTART', WIDTH / 2, 502);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd77d';
  ctx.fillText(`BEST SCORE  ${String(game.best).padStart(6, '0')}`, WIDTH / 2, 555);
}

function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(5,5,21,0.7)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawWordmark(ctx, 'THE REEF REMEMBERS YOUR LIGHT');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff99bd';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.letterSpacing = '4px';
  glow(ctx, '#ff4d9d', 20);
  ctx.fillText('THE LIGHT FADES', WIDTH / 2, 354);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f2fffb';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), WIDTH / 2, 429);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#a9dbdf';
  ctx.fillText(`WAVE ${game.wave} REACHED     •     ${game.motesCollected} MOTES GATHERED`, WIDTH / 2, 466);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd77d';
  ctx.fillText(`BEST SCORE  ${String(game.best).padStart(6, '0')}`, WIDTH / 2, 500);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#071528';
  roundedRect(ctx, WIDTH / 2 - 132, 535, 264, 52, 18);
  ctx.fillStyle = '#8affef';
  glow(ctx, '#53fff0', 17);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#09202e';
  ctx.fillText('PLAY AGAIN  ·  R', WIDTH / 2, 569);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,8,27,0.63)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bafff4';
  ctx.font = '800 42px system-ui, sans-serif';
  ctx.letterSpacing = '5px';
  glow(ctx, '#45f6e5', 20);
  ctx.fillText('REEF AT REST', WIDTH / 2, HEIGHT / 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#d7e9ef';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.letterSpacing = '1px';
  ctx.fillText('PRESS P TO RETURN', WIDTH / 2, HEIGHT / 2 + 42);
}

export function render(ctx, game) {
  drawBackdrop(ctx, game.time);
  for (const mote of game.motes) drawMote(ctx, mote, game.time);
  for (const shadow of game.shadows) drawShadow(ctx, shadow, game.time);
  drawEffects(ctx, game);
  drawFish(ctx, game.fish, game.time);
  if (game.screen !== 'title') drawHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'end') drawEnd(ctx, game);
  if (game.screen === 'paused') drawPause(ctx);
  if (game.screen === 'play' && game.waveClearTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8fff9';
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.letterSpacing = '4px';
    glow(ctx, '#65fff0', 20);
    ctx.fillText(`WAVE ${game.wave - 1} CLEARED`, WIDTH / 2, HEIGHT / 2 - 120);
    ctx.shadowBlur = 0;
  }
}

export function fitCanvas(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const scale = Math.min(width / WIDTH, height / HEIGHT);
  const x = (width - WIDTH * scale) / 2;
  const y = (height - HEIGHT * scale) / 2;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * x, dpr * y);
  return { scale, x, y };
}

export function pointerToGame(event, canvas, layout) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left - layout.x) / layout.scale,
    y: (event.clientY - bounds.top - layout.y) / layout.scale,
  };
}
