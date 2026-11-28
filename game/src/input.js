// Keyboard, mouse and pointer lock. Held keys steer the body; one-shot presses (plant, restart,
// hotbar slot, break and place) are queued and taken once by the frame loop.

const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']);

export function createInput(canvas, onChange) {
  const held = new Set();
  const look = { dx: 0, dy: 0 };
  const queue = { slot: -1, plant: false, restart: false, dig: false, place: false };
  let locked = false;

  function setLocked(value) {
    locked = value;
    if (!value) held.clear();
    if (onChange) onChange(value);
  }

  function requestLock() {
    if (document.pointerLockElement === canvas) return;
    const result = canvas.requestPointerLock?.();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  }

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    if (/^Digit[1-6]$/.test(event.code)) queue.slot = Number(event.code.slice(5)) - 1;
    if (event.code === 'KeyE') queue.plant = true;
    if (event.code === 'KeyR') queue.restart = true;
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    if (locked) document.exitPointerLock?.();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    if (document.pointerLockElement !== canvas) {
      requestLock();
      return;
    }
    if (event.button === 0) queue.dig = true;
    if (event.button === 2) queue.place = true;
  });
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas) return;
    look.dx += event.movementX || 0;
    look.dy += event.movementY || 0;
  });
  document.addEventListener('pointerlockchange', () => setLocked(document.pointerLockElement === canvas));
  document.addEventListener('pointerlockerror', () => setLocked(false));

  return {
    requestLock,
    isLocked: () => locked,
    /** One frame's controls: the held axes plus every one-shot press since the last call. */
    take() {
      const forward = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
      const strafe = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const snapshot = {
        forward,
        strafe,
        jump: held.has('Space'),
        sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
        lookX: look.dx,
        lookY: look.dy,
        slot: queue.slot,
        plant: queue.plant,
        restart: queue.restart,
        dig: queue.dig,
        place: queue.place,
      };
      look.dx = 0;
      look.dy = 0;
      queue.slot = -1;
      queue.plant = false;
      queue.restart = false;
      queue.dig = false;
      queue.place = false;
      return snapshot;
    },
  };
}
