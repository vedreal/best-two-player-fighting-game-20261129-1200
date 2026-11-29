// Screenshot presets: ?shot=title, ?shot=fight or ?shot=ko in the URL puts
// the game into a real state of its own, rendered by the same code that
// runs a live match. The maker uses these to take the entry screenshots.

import { FIGHTERS, makeFighterState } from './fighters.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return shot === 'title' || shot === 'fight' || shot === 'ko' ? shot : null;
}

// Build the two fighters in the middle of a fight: Kara mid-jab with a
// spark on Tara, both health bars partway down, the clock running.
export function applyFightShot(game) {
  const { first, second, combat } = game;
  first.x = 380;
  second.x = 560;
  first.health = 62;
  second.health = 71;
  first.meter = 64;
  second.meter = 38;
  first.roundsWon = 1;
  first.state = 'attack';
  first.stateFrame = 5;
  first.attack = { name: 'jab' };
  first.attackHasHit = true;
  second.state = 'hitstun';
  second.stateFrame = 2;
  second.hitFlash = 0;
  combat.sparks.push({ x: 520, y: 380, kind: 'jab', life: 12, maxLife: 14 });
  combat.floaters.push({ x: 560, y: 330, text: '-5', color: '#ffd23f', life: 36 });
  game.secondsLeft = 47;
  game.phase = 'fight';
}

// The end of a match: Tara down on the floor, Kara standing, the K.O.
// banner up and the winner named.
export function applyKoShot(game) {
  const { first, second } = game;
  first.x = 400;
  second.x = 590;
  first.health = 34;
  second.health = 0;
  first.meter = 20;
  second.meter = 80;
  first.roundsWon = 2;
  second.roundsWon = 1;
  second.ko = true;
  second.state = 'idle';
  game.secondsLeft = 31;
  game.phase = 'matchEnd';
  game.winner = first;
  game.banner = { text: 'K.O.!', sub: 'KARA WINS THE MATCH', until: Infinity };
}

export function freshFighters() {
  const first = makeFighterState(FIGHTERS.kara, 300, 1);
  const second = makeFighterState(FIGHTERS.tara, 660, -1);
  return { first, second };
}
