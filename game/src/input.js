export function createInput(canvas) {
  const held = new Set();
  let pointer = { x: 0, y: 0, clicked: false };
  const keydown = (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    held.add(key);
  };
  const keyup = (event) => held.delete(event.key.toLowerCase());
  const blur = () => held.clear();
  const click = (event) => {
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: (event.clientX - bounds.left) * 1280 / bounds.width, y: (event.clientY - bounds.top) * 720 / bounds.height, clicked: true };
  };
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointerdown', click);
  return {
    controls() {
      return {
        throttle: held.has('w') || held.has('arrowup') ? 1 : 0,
        brake: held.has('s') || held.has('arrowdown') ? 1 : 0,
        steer: (held.has('d') || held.has('arrowright') ? 1 : 0) - (held.has('a') || held.has('arrowleft') ? 1 : 0),
        handbrake: held.has(' '),
      };
    },
    consumePointer() {
      if (!pointer.clicked) return null;
      const value = { x: pointer.x, y: pointer.y };
      pointer.clicked = false;
      return value;
    },
    pressed(key) { return held.has(key.toLowerCase()); },
  };
}
