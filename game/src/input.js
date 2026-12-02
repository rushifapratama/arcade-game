// Keyboard and mouse input. Held keys steer the ship; one-shot presses (bomb, start,
// pause, mute) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. The mouse steers by position: the
// ship chases the pointer, and a click drops a nova bomb.

export const ACTION_CONFIRM = 1;
export const ACTION_BOMB = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const BOMB = new Set(['KeyB']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target, field) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  /** Pointer position in logical field coordinates, or null when the mouse never moved. */
  let pointer = null;
  let pointerActive = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (BOMB.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BOMB;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });

  function toField(event) {
    const rect = target.getBoundingClientRect();
    const scaleX = field.width / rect.width;
    const scaleY = field.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }
  target.addEventListener('pointermove', (event) => {
    pointer = toField(event);
    pointerActive = true;
  });
  target.addEventListener('pointerdown', (event) => {
    pointer = toField(event);
    pointerActive = true;
    if (event.button === 2) actions |= ACTION_BOMB;
    else if (event.button === 0) actions |= ACTION_CONFIRM;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Steering from held keys: {x: -1..1, y: -1..1}. */
    keys() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The pointer target, or null when the mouse has not steered yet. */
    pointerTarget() {
      return pointerActive ? pointer : null;
    },
    /** True while the mouse has steered at least once (keyboard still overrides it). */
    hasPointer() {
      return pointerActive;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
