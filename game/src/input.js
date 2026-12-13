// Input translation: mouse and keyboard become semantic game actions for the controller.
import { tileAtPixel } from './config.js';

export function attachInput(canvas, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      px: (event.clientX - rect.left) * (canvas.width / rect.width),
      py: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const { px, py } = toGame(event);
    handlers.onHover(tileAtPixel(px, py), px, py);
  });
  canvas.addEventListener('click', (event) => {
    const { px, py } = toGame(event);
    handlers.onClick(tileAtPixel(px, py), px, py);
  });
  canvas.addEventListener('mouseleave', () => handlers.onHover(null, -1, -1));
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    };
    if (moves[k]) { event.preventDefault(); handlers.onCursorMove(moves[k][0], moves[k][1]); }
    else if (k === 'enter') handlers.onConfirm();
    else if (k === ' ') { event.preventDefault(); handlers.onEndTurn(); }
    else if (k === '1') handlers.onAbility();
    else if (k === 'escape') handlers.onCancel();
    else if (k === 'h') handlers.onHelp();
    else if (k === 'm') handlers.onMute();
    else if (k === 'tab') { event.preventDefault(); handlers.onCycleTarget(event.shiftKey ? -1 : 1); }
  });
}

export function fitCanvasToWindow(canvas) {
  const fit = () => {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    canvas.style.width = Math.floor(1280 * scale) + 'px';
    canvas.style.height = Math.floor(800 * scale) + 'px';
  };
  window.addEventListener('resize', fit);
  fit();
}
