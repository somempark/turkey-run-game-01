// Input for Turkey Run: keyboard, mouse and touch, one job.
// The game reads only this module's state; it never touches DOM events
// itself. Keys are edge-triggered (pressed this frame) and held separately,
// so a jump fires once per press even if the key is held down.

// Keys that act: jump, slide/hide, restart, mute, start.
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const HIDE_KEYS = new Set(['KeyH']);
const RESTART_KEYS = new Set(['KeyR', 'Enter']);
const MUTE_KEYS = new Set(['KeyM']);

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let pointerJump = false; // a click/tap queues one jump
  let pointerPos = { x: 0, y: 0 };

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (JUMP_KEYS.has(event.code) || SLIDE_KEYS.has(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointerPos = {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 540,
    };
    pointerJump = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    // Held-down queries, for sliding and hiding.
    jumpHeld() {
      return [...JUMP_KEYS].some((k) => held.has(k));
    },
    slideHeld() {
      return [...SLIDE_KEYS].some((k) => held.has(k));
    },
    hideHeld() {
      return [...HIDE_KEYS].some((k) => held.has(k));
    },
    // Edge queries, consumed once per frame by endFrame().
    jumpPressed() {
      return [...JUMP_KEYS].some((k) => pressed.has(k)) || pointerJump;
    },
    hidePressed() {
      return [...HIDE_KEYS].some((k) => pressed.has(k));
    },
    restartPressed() {
      return [...RESTART_KEYS].some((k) => pressed.has(k));
    },
    mutePressed() {
      return [...MUTE_KEYS].some((k) => pressed.has(k));
    },
    anyPressed() {
      return pressed.size > 0 || pointerJump;
    },
    pointer() {
      return pointerPos;
    },
    // Call once per frame after the game has read the edges.
    endFrame() {
      pressed.clear();
      pointerJump = false;
    },
    // Test hook: pretend a key was pressed (used by the Node autopilot).
    inject(code) {
      pressed.add(code);
      held.add(code);
    },
    release(code) {
      held.delete(code);
    },
  };
}
