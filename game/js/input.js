// input.js — keyboard and mouse for the keeper.
// WASD / arrow keys walk, the mouse aims and clicks beds, holding the
// mouse (or Space) fires the water jet, 1/2/3 choose the seed packet,
// P pauses and Enter starts or restarts.

export function createInputState(canvas, handlers) {
  const input = {
    keysDown: new Set(),
    mouseX: 480,
    mouseY: 320,
    mouseDown: false,
  };

  function canvasPointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    input.keysDown.add(key);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'enter') handlers.onConfirmKey();
    if (key === 'p' || key === 'escape') handlers.onPauseKey();
    if (key === '1' || key === '2' || key === '3') handlers.onSeedKey(Number(key) - 1);
    if (key === ' ') handlers.onSprayHeld(true);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    input.keysDown.delete(key);
    if (key === ' ') handlers.onSprayHeld(false);
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPointFromEvent(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPointFromEvent(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    handlers.onCanvasPress(point.x, point.y);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    const point = canvasPointFromEvent(touch);
    input.mouseX = point.x;
    input.mouseY = point.y;
    handlers.onCanvasPress(point.x, point.y);
  }, { passive: false });

  return input;
}
