// The two fighters of Ember Clash. Original characters, drawn from scratch:
// Kara, an ember brawler with fast fists, and Tara, a tide dancer whose
// kicks and ice shard reach further. Each move's reach, damage and pushback
// are what make the match-up worth learning.

export const FIGHTERS = {
  kara: {
    id: 'kara',
    name: 'KARA',
    title: 'the Ember Brawler',
    height: 134,
    width: 46,
    palette: {
      skin: '#f2c184',
      skinShade: '#d99a5b',
      cloth: '#c62f2f',
      clothDark: '#8f1f1f',
      trim: '#ffb347',
      hair: '#ff7a1a',
      accent: '#ffd23f',
    },
    // Kara is quick on her feet and her jab chains fast; her heavy is a
    // short elbow, so she has to get close to hurt you.
    walkSpeed: 3.7,
    jumpSpeed: 13.8,
    moves: {
      jab: { damage: 5, reach: 72, push: 2.5, height: 'mid', kind: 'punch' },
      heavy: { damage: 11, reach: 92, push: 6, height: 'mid', kind: 'elbow' },
      special: { damage: 15, reach: 150, push: 9, height: 'mid', kind: 'emberRush' },
    },
    blurb: 'Fast fists, close range. Her Ember Rush lunges across the floor in a burst of flame.',
  },
  tara: {
    id: 'tara',
    name: 'TARA',
    title: 'the Tide Dancer',
    height: 116,
    width: 56,
    palette: {
      skin: '#e8b98d',
      skinShade: '#c98f5e',
      cloth: '#1f7a8c',
      clothDark: '#14586a',
      trim: '#9be7ff',
      hair: '#2b4a6f',
      accent: '#b8f1ff',
    },
    // Tara is slower to walk but her sweeping kicks outrange Kara, and her
    // special throws an ice shard that travels the whole stage.
    walkSpeed: 3.1,
    jumpSpeed: 13.2,
    moves: {
      jab: { damage: 4, reach: 66, push: 2, height: 'mid', kind: 'palm' },
      heavy: { damage: 12, reach: 118, push: 7, height: 'low', kind: 'sweep' },
      special: { damage: 13, reach: 900, push: 8, height: 'mid', kind: 'iceShard' },
    },
    blurb: 'Long sweeping kicks and a travelling ice shard. Keep her at range and she controls the fight.',
  },
};

// A fresh fighter state for a round. Position is the fighter's feet centre.
export function makeFighterState(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    state: 'idle',
    stateFrame: 0,
    attack: null,
    attackHasHit: false,
    health: 100,
    meter: 0,
    roundsWon: 0,
    blocking: false,
    crouching: false,
    airborne: false,
    hitFlash: 0,
    blockFlash: 0,
    ko: false,
  };
}

// The hit box of the move currently being thrown, in arena coordinates.
// Returns null when the fighter is not in an active attack frame.
export function activeHitBox(fighter, phases) {
  if (!fighter.attack) return null;
  const phase = phases[fighter.attack.name];
  const frame = fighter.stateFrame;
  if (frame < phase.startup || frame >= phase.startup + phase.active) return null;
  const move = fighter.def.moves[fighter.attack.name];
  const reach = move.reach;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const left = fighter.facing > 0 ? front : front - reach;
  const top = move.height === 'low' ? 0 : 40;
  return {
    left,
    right: left + reach,
    top,
    bottom: fighter.def.height,
    damage: move.damage,
    push: move.push,
    height: move.height,
    kind: move.kind,
  };
}
