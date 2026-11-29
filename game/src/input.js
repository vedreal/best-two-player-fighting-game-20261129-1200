// Keyboard input for both players on one keyboard, plus the title screen.
// Keys are read as a held set each frame, so a held key keeps working and
// a fresh press is a new edge. Blocking is holding away from the opponent,
// the way classic fighting games do it.

export function makeInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    anyKey: false,
  };
}

export function attachKeyboard(input, canvas) {
  const gameKeys = new Set([
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'KeyJ', 'KeyK', 'KeyL', 'Enter', 'KeyR', 'Space',
  ]);
  window.addEventListener('keydown', (event) => {
    if (!gameKeys.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    input.held.add(event.code);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
  // A mouse click counts as "press start" on the title and result screens,
  // so the game is playable with keyboard and mouse.
  canvas.addEventListener('mousedown', () => {
    input.anyKey = true;
    input.pressed.add('Enter');
  });
}

// Turn the raw held keys into one player's intent for this frame.
export function readPlayerIntent(input, mapping, fighter, opponent) {
  const held = input.held;
  const toward = fighter.facing > 0 ? mapping.right : mapping.left;
  const away = fighter.facing > 0 ? mapping.left : mapping.right;
  return {
    moveLeft: held.has(mapping.left),
    moveRight: held.has(mapping.right),
    jump: held.has(mapping.jump),
    crouch: held.has(mapping.crouch),
    block: held.has(away) && !held.has(toward),
    jab: input.pressed.has(mapping.jab),
    heavy: input.pressed.has(mapping.heavy),
    special: input.pressed.has(mapping.special),
  };
}

// Fresh presses live for exactly one frame; call after the frame is stepped.
export function endFrame(input) {
  input.pressed.clear();
  input.anyKey = false;
}
