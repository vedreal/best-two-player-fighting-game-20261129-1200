// Ember Clash tuning: arena size, physics and round rules in one place.
// Every number here is a design choice, not a copy of another game's data.

export const ARENA = {
  width: 960,
  height: 540,
  groundY: 452,
  leftWall: 48,
  rightWall: 912,
  gravity: 0.85,
  walkSpeed: 3.4,
  jumpSpeed: 13.5,
};

export const MATCH = {
  roundSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  meterPerHitDealt: 9,
  meterPerHitTaken: 6,
  chipDamage: 1,
  hitstopLight: 4,
  hitstopHeavy: 7,
  hitstopSpecial: 9,
  blockstunFrames: 10,
};

// How long each phase of a move lasts, in frames at 60 fps.
// startup: before the hit lands. active: the hit can connect.
// recovery: the fighter cannot act again yet.
export const MOVE_PHASES = {
  jab: { startup: 4, active: 3, recovery: 8 },
  heavy: { startup: 10, active: 4, recovery: 16 },
  special: { startup: 14, active: 6, recovery: 22 },
};

export const CONTROLS = {
  playerOne: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    crouch: 'KeyS',
    jab: 'KeyF',
    heavy: 'KeyG',
    special: 'KeyH',
    label: 'P1: A/D move, W jump, S crouch, F jab, G heavy, H special, hold away to block',
  },
  playerTwo: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    crouch: 'ArrowDown',
    jab: 'KeyJ',
    heavy: 'KeyK',
    special: 'KeyL',
    label: 'P2: Arrows move/jump/crouch, J jab, K heavy, L special, hold away to block',
  },
};
