// The fight itself: movement, attacks, blocking, hits, projectiles and
// the round timer. One step is one 60 fps frame. A hit freezes both
// fighters for a few frames (hit-stop) so a landed blow has weight.

import { ARENA, MATCH, MOVE_PHASES } from './config.js';
import { activeHitBox } from './fighters.js';

export function makeCombat() {
  return {
    hitstop: 0,
    projectiles: [],
    sparks: [],
    floaters: [],
    shake: 0,
    koSlowdown: 0,
  };
}

function bodyBox(fighter) {
  return {
    left: fighter.x - fighter.def.width / 2,
    right: fighter.x + fighter.def.width / 2,
    top: fighter.y + (fighter.crouching ? 34 : 0),
    bottom: fighter.y + fighter.def.height,
  };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function spawnSpark(combat, x, y, kind) {
  combat.sparks.push({ x, y, kind, life: 14, maxLife: 14 });
}

function spawnFloater(combat, x, y, text, color) {
  combat.floaters.push({ x, y, text, color, life: 40 });
}

export function applyDamage(combat, attacker, defender, damage, push, kind) {
  const blocked = defender.blocking && !defender.airborne;
  if (blocked) {
    defender.health = Math.max(0, defender.health - MATCH.chipDamage);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.blockFlash = 10;
    defender.x += defender.facing * -push * 0.4;
    combat.hitstop = Math.max(combat.hitstop, 3);
    spawnSpark(combat, defender.x - defender.facing * defender.def.width / 2,
      defender.y + 55, 'block');
    spawnFloater(combat, defender.x, defender.y - 6, 'BLOCK', '#9be7ff');
    return { blocked: true, ko: false };
  }
  defender.health = Math.max(0, defender.health - damage);
  defender.state = 'hitstun';
  defender.stateFrame = 0;
  defender.hitFlash = 8;
  defender.x += defender.facing * -push;
  defender.meter = Math.min(MATCH.maxMeter, defender.meter + MATCH.meterPerHitTaken);
  attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + MATCH.meterPerHitDealt);
  const stop = kind === 'special' || kind === 'emberRush' ? MATCH.hitstopSpecial
    : kind === 'heavy' || kind === 'sweep' ? MATCH.hitstopHeavy : MATCH.hitstopLight;
  combat.hitstop = Math.max(combat.hitstop, stop);
  combat.shake = kind === 'special' ? 7 : 4;
  spawnSpark(combat, defender.x - defender.facing * defender.def.width / 2,
    defender.y + 55, kind);
  spawnFloater(combat, defender.x, defender.y - 6, `-${damage}`, '#ffd23f');
  return { blocked: false, ko: defender.health <= 0 };
}

// Step one fighter: movement, jumping, crouching and starting attacks.
// Returns the name of a special that needs a projectile, or null.
export function stepFighter(fighter, opponent, intent, combat) {
  fighter.hitFlash = Math.max(0, fighter.hitFlash - 1);
  fighter.blockFlash = Math.max(0, fighter.blockFlash - 1);
  fighter.stateFrame += 1;

  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    const stun = fighter.state === 'hitstun' ? 14 : MATCH.blockstunFrames;
    if (fighter.stateFrame >= stun) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
    applyPhysics(fighter);
    return null;
  }

  if (fighter.state === 'attack') {
    const phase = MOVE_PHASES[fighter.attack.name];
    // Kara's Ember Rush lunges forward while its hit is live.
    if (fighter.attack.name === 'special' &&
        fighter.def.moves.special.kind === 'emberRush' &&
        fighter.stateFrame >= phase.startup &&
        fighter.stateFrame < phase.startup + phase.active) {
      fighter.x += fighter.facing * 7;
    }
    if (fighter.stateFrame >= phase.startup + phase.active + phase.recovery) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.attack = null;
    }
    applyPhysics(fighter);
    return null;
  }

  if (fighter.ko) {
    applyPhysics(fighter);
    return null;
  }

  // Ground control.
  fighter.blocking = intent.block && !fighter.airborne;
  fighter.crouching = intent.crouch && !fighter.airborne;

  if (!fighter.airborne) {
    if (intent.jump) {
      fighter.vy = -fighter.def.jumpSpeed;
      fighter.airborne = true;
      fighter.state = 'jump';
      fighter.stateFrame = 0;
    } else if (intent.crouch) {
      fighter.state = 'crouch';
    } else if (intent.moveLeft || intent.moveRight) {
      const dir = intent.moveLeft ? -1 : 1;
      fighter.x += dir * fighter.def.walkSpeed;
      fighter.state = 'walk';
    } else {
      fighter.state = fighter.blocking ? 'block' : 'idle';
    }
  }

  // Attacks only start on the ground, from idle, walk, crouch or block.
  if (!fighter.airborne && !fighter.blocking) {
    if (intent.special && fighter.meter >= 50) {
      fighter.meter -= 50;
      return startAttack(fighter, 'special');
    }
    if (intent.heavy) return startAttack(fighter, 'heavy');
    if (intent.jab) return startAttack(fighter, 'jab');
  }

  applyPhysics(fighter);
  return null;
}

function startAttack(fighter, name) {
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.attack = { name };
  fighter.attackHasHit = false;
  fighter.crouching = false;
  return name === 'special' && fighter.def.moves.special.kind === 'iceShard'
    ? 'iceShard'
    : null;
}

function applyPhysics(fighter) {
  if (fighter.airborne) {
    fighter.vy += ARENA.gravity;
    fighter.y += fighter.vy;
    if (fighter.y >= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      fighter.airborne = false;
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  }
  fighter.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, fighter.x));
}

// Resolve the attacks that are in their active frames this frame.
export function resolveAttacks(combat, first, second) {
  for (const [attacker, defender] of [[first, second], [second, first]]) {
    if (attacker.attackHasHit || !attacker.attack) continue;
    const box = activeHitBox(attacker, MOVE_PHASES);
    if (!box) continue;
    const target = bodyBox(defender);
    if (!boxesOverlap(box, target)) continue;
    // A low sweep only catches a standing fighter; a crouching one ducks it.
    if (box.height === 'low' && defender.crouching && !defender.airborne) continue;
    attacker.attackHasHit = true;
    applyDamage(combat, attacker, defender, box.damage, box.push, box.kind);
  }
}

// A travelling ice shard: moves across the stage and hurts on contact.
export function spawnShard(combat, fighter) {
  combat.projectiles.push({
    x: fighter.x + fighter.facing * 40,
    y: fighter.y + 62,
    vx: fighter.facing * 9,
    owner: fighter,
    life: 120,
  });
}

export function stepProjectiles(combat, first, second) {
  for (const shard of combat.projectiles) {
    shard.x += shard.vx;
    shard.life -= 1;
  }
  combat.projectiles = combat.projectiles.filter(
    (s) => s.life > 0 && s.x > 0 && s.x < ARENA.width,
  );
  for (const shard of combat.projectiles) {
    const target = shard.owner === first ? second : first;
    const box = bodyBox(target);
    if (shard.x > box.left - 6 && shard.x < box.right + 6 &&
        shard.y > box.top && shard.y < box.bottom && !target.ko) {
      shard.life = 0;
      applyDamage(combat, shard.owner, target,
        target.def.moves.special.damage, 8, 'iceShard');
    }
  }
  combat.projectiles = combat.projectiles.filter((s) => s.life > 0);
}

// Keep the fighters from walking through each other.
export function separateFighters(first, second) {
  const minGap = (first.def.width + second.def.width) / 2 + 4;
  const gap = second.x - first.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  first.x = Math.max(ARENA.leftWall, first.x - push * dir);
  second.x = Math.min(ARENA.rightWall, second.x + push * dir);
}

export function stepEffects(combat) {
  combat.sparks = combat.sparks.filter((s) => (s.life -= 1) > 0);
  combat.floaters = combat.floaters.filter((f) => (f.life -= 1) > 0);
  combat.shake = Math.max(0, combat.shake - 1);
}
