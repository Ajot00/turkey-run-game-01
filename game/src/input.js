// Keyboard and pointer input. Held keys steer; one-shot presses (jump, slide,
// bribe, hide, start, restart, pause, mute) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never
// counted twice. Pointer taps on the canvas count as jump; buttons on the
// menus are real DOM buttons the page wires up separately.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_BRIBE = 4;
export const ACTION_HIDE = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;
export const ACTION_RESTART = 128;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const BRIBE = new Set(['KeyC']);
const HIDE = new Set(['KeyH']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);
const FASTER = new Set(['ArrowRight', 'KeyD']);
const SLOWER = new Set(['ArrowLeft', 'KeyA']);

export function createInput(target) {
  let faster = false;
  let slower = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (FASTER.has(event.code)) faster = true;
    else if (SLOWER.has(event.code)) slower = true;
    else if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (SLIDE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SLIDE;
    } else if (BRIBE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BRIBE;
    } else if (HIDE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HIDE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (FASTER.has(event.code)) faster = false;
    else if (SLOWER.has(event.code)) slower = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of
  // everything on blur so the turkey never runs away on its own.
  window.addEventListener('blur', () => {
    faster = false;
    slower = false;
  });
  // A tap anywhere on the canvas is a jump (and a confirm on the menus);
  // the buttons below the canvas are the precise controls.
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });

  return {
    /** +1 to hurry, -1 to hang back, 0 to run at the zone's pace. */
    pace() {
      return (faster ? 1 : 0) - (slower ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Queue a one-shot action from a menu button. */
    press(flag) {
      actions |= flag;
    },
  };
}
