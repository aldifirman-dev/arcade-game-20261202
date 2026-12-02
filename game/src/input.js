const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput(canvas, onAction) {
  const held = new Set();
  const input = { up: false, down: false, left: false, right: false, pulse: false };
  let mouseDown = false;
  function sync() {
    input.up = held.has('up');
    input.down = held.has('down');
    input.left = held.has('left');
    input.right = held.has('right');
  }
  window.addEventListener('keydown', (event) => {
    if (KEYS[event.code] || ['Space', 'KeyP', 'KeyM', 'KeyR', 'Enter'].includes(event.code)) event.preventDefault();
    if (KEYS[event.code]) { held.add(KEYS[event.code]); sync(); }
    if (!event.repeat && event.code === 'Space') { input.pulse = true; onAction('pulse'); }
    if (!event.repeat && event.code === 'KeyP') onAction('pause');
    if (!event.repeat && event.code === 'KeyM') onAction('mute');
    if (!event.repeat && event.code === 'KeyR') onAction('restart');
    if (!event.repeat && event.code === 'Enter') onAction('start');
  });
  window.addEventListener('keyup', (event) => {
    if (KEYS[event.code]) { held.delete(KEYS[event.code]); sync(); }
    if (event.code === 'Space') input.pulse = false;
  });
  window.addEventListener('blur', () => { held.clear(); sync(); input.pulse = false; });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    canvas.setPointerCapture(event.pointerId);
    onAction('click', event);
    if (event.button === 0) { input.pulse = true; onAction('pulse'); }
  });
  canvas.addEventListener('pointerup', () => { mouseDown = false; input.pulse = false; });
  canvas.addEventListener('pointercancel', () => { mouseDown = false; input.pulse = false; });
  return {
    state: input,
    releasePulse() { input.pulse = false; },
    get mouseDown() { return mouseDown; },
  };
}
