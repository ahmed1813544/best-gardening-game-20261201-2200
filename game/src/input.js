// Keyboard and pointer input for Sunnypatch Garden. Pointer position is tracked
// in the canvas's logical coordinates; clicks are queued as events the loop
// takes once, so a fast click between frames is never lost or counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyN']);
const MUTE = new Set(['KeyM']);
const TOOL_KEYS = { KeyT: 'trowel', KeyW: 'water', KeyH: 'hand' };
const SEED_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 };

export function createInput(canvas, logicalWidth, logicalHeight) {
  let actions = 0;
  let toolKey = null;
  let seedKey = null;
  const pointer = { x: -100, y: -100, inside: false };
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * logicalWidth,
      y: ((event.clientY - rect.top) / rect.height) * logicalHeight,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code in TOOL_KEYS) {
      if (!event.repeat) toolKey = TOOL_KEYS[event.code];
    } else if (event.code in SEED_KEYS) {
      if (!event.repeat) seedKey = SEED_KEYS[event.code];
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const pos = toLogical(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = toLogical(event);
    clicks.push(pos);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.inside = true;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    pointer.inside = false;
  });

  return {
    pointer,
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A tool key pressed since the last call, or null. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
    /** A seed number key pressed since the last call, or null. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = null;
      return taken;
    },
    /** Click positions since the last call, in logical coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
