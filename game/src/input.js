// input.js — keyboard + mouse input with frame-aware "just pressed" edges.
// The game loop reads isJustPressed() once per fixed step and then calls
// clearJustPressed(), so a single key press is never counted twice and a
// press landing between frames is never lost.
const JUST_KEYS = ['left', 'right', 'jump', 'duck', 'start', 'mute', 'pause'];

export function createInput(canvas) {
  const held = new Set();
  const just = new Set();
  let laneClick = -1; // lane index clicked this frame, -1 = none
  let turkeyClick = false; // true when the turkey itself was clicked

  function mark(action) {
    if (!just.has(action)) just.add(action);
    held.add(action);
  }

  function keyToAction(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
    if (code === 'ArrowRight' || code === 'KeyD') return 'right';
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') return 'jump';
    if (code === 'ArrowDown' || code === 'KeyS') return 'duck';
    if (code === 'Enter') return 'start';
    if (code === 'KeyM') return 'mute';
    if (code === 'KeyP') return 'pause';
    return null;
  }

  function onKeyDown(event) {
    const action = keyToAction(event.code);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) mark(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = keyToAction(event.code);
    if (action) held.delete(action);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    // Clicking the turkey hops; clicking a lane row switches to it.
    if (x > 220 && x < 390 && y > 300 && y < 660) {
      turkeyClick = true;
      mark('jump');
      return;
    }
    const rows = [392, 492, 592];
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rows.length; i++) {
      const d = Math.abs(y - rows[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    laneClick = best;
    mark('start');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    isHeld(action) {
      return held.has(action);
    },
    isJustPressed(action) {
      return just.has(action);
    },
    // Lane the player clicked this frame, or -1.
    clickedLane() {
      return laneClick;
    },
    // True if the player clicked the turkey this frame.
    clickedTurkey() {
      return turkeyClick;
    },
    clearJustPressed() {
      just.clear();
      laneClick = -1;
      turkeyClick = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}

export const JUST_ACTIONS = JUST_KEYS;
