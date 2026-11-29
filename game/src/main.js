// Ember Clash: the game loop and the match state machine.
// Title screen, round intro, the fight, round end and match end, with
// the timer, best-of-three rounds and a restart.

import { ARENA, MATCH, CONTROLS } from './config.js';
import { FIGHTERS, makeFighterState } from './fighters.js';
import {
  makeCombat, stepFighter, resolveAttacks, stepProjectiles, spawnShard,
  separateFighters, stepEffects, applyDamage,
} from './combat.js';
import { makeInput, attachKeyboard, readPlayerIntent, endFrame } from './input.js';
import {
  drawStage, drawFighter, drawSparks, drawProjectiles, drawHud,
  drawBanner, drawFloaters,
} from './render.js';
import { makeAudio, unlockAudio, sfx } from './audio.js';
import { shotFromUrl, applyFightShot, applyKoShot, freshFighters } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const audio = makeAudio();
const input = makeInput();
attachKeyboard(input, canvas);

const game = {
  phase: 'title',
  first: null,
  second: null,
  combat: makeCombat(),
  round: 1,
  framesLeft: MATCH.roundSeconds * 60,
  secondsLeft: MATCH.roundSeconds,
  phaseTimer: 0,
  winner: null,
  roundWinner: null,
  banner: null,
  frozen: false,
  time: 0,
};

function resetRound() {
  const winsOne = game.first ? game.first.roundsWon : 0;
  const winsTwo = game.second ? game.second.roundsWon : 0;
  const { first, second } = freshFighters();
  first.roundsWon = winsOne;
  second.roundsWon = winsTwo;
  game.first = first;
  game.second = second;
  game.combat = makeCombat();
  game.framesLeft = MATCH.roundSeconds * 60;
  game.secondsLeft = MATCH.roundSeconds;
  game.winner = null;
  game.roundWinner = null;
  game.banner = { text: `ROUND ${game.round}`, sub: 'FIGHT!', until: game.time + 1200 };
  game.phase = 'intro';
  game.phaseTimer = 0;
  sfx.round(audio);
}

function startMatch() {
  game.round = 1;
  const { first, second } = freshFighters();
  game.first = first;
  game.second = second;
  game.combat = makeCombat();
  resetRound();
}

function endRound(winner, reason) {
  game.phase = 'roundEnd';
  game.phaseTimer = 0;
  game.roundWinner = winner;
  if (winner) winner.roundsWon += 1;
  const loser = winner === game.first ? game.second : game.first;
  if (reason === 'ko' && loser) {
    loser.ko = true;
    loser.state = 'idle';
    sfx.ko(audio);
  }
  if (winner && winner.roundsWon >= MATCH.roundsToWin) {
    game.phase = 'matchEnd';
    game.winner = winner;
    game.banner = { text: 'K.O.!', sub: `${winner.def.name} WINS THE MATCH`, until: Infinity };
    sfx.win(audio);
  } else {
    game.banner = {
      text: reason === 'ko' ? 'K.O.!' : reason === 'draw' ? 'DRAW' : 'TIME!',
      sub: winner ? `${winner.def.name} TAKES ROUND ${game.round}` : 'NO ONE TAKES THE ROUND',
      until: game.time + 2400,
    };
  }
}

function stepFight() {
  const { first, second, combat } = game;

  // Face each other.
  first.facing = first.x < second.x ? 1 : -1;
  second.facing = second.x < first.x ? 1 : -1;

  if (combat.hitstop > 0) {
    combat.hitstop -= 1;
    stepEffects(combat);
    return;
  }

  const intentOne = readPlayerIntent(input, CONTROLS.playerOne, first, second);
  const intentTwo = readPlayerIntent(input, CONTROLS.playerTwo, second, first);

  // Attack sounds on the press, so the sound matches the motion.
  for (const [fighter, intent] of [[first, intentOne], [second, intentTwo]]) {
    if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch') {
      if (intent.jab) sfx.jab(audio);
      else if (intent.heavy) sfx.heavy(audio);
      else if (intent.special && fighter.meter >= 50) sfx.special(audio);
      if (intent.jump && !fighter.airborne) sfx.jump(audio);
    }
  }

  const spawnOne = stepFighter(first, second, intentOne, combat);
  const spawnTwo = stepFighter(second, first, intentTwo, combat);
  if (spawnOne === 'iceShard') spawnShard(combat, first);
  if (spawnTwo === 'iceShard') spawnShard(combat, second);

  separateFighters(first, second);
  resolveAttacks(combat, first, second);
  stepProjectiles(combat, first, second);
  stepEffects(combat);

  // A blocked hit still makes a sound, checked here by the block flash.
  if (first.blockFlash === 10 || second.blockFlash === 10) sfx.block(audio);

  // Round timer.
  game.framesLeft -= 1;
  game.secondsLeft = Math.max(0, Math.ceil(game.framesLeft / 60));
  if (game.framesLeft <= 0) {
    if (first.health === second.health) endRound(null, 'draw');
    else endRound(first.health > second.health ? first : second, 'time');
    return;
  }
  if (first.health <= 0) endRound(second, 'ko');
  else if (second.health <= 0) endRound(first, 'ko');
}

function step() {
  game.time += 16;
  if (game.phase === 'title') {
    if (input.anyKey) {
      unlockAudio(audio);
      startMatch();
    }
    return;
  }
  if (game.phase === 'intro') {
    game.phaseTimer += 1;
    if (game.phaseTimer > 75) {
      game.phase = 'fight';
      game.banner = null;
    }
    return;
  }
  if (game.phase === 'fight') {
    stepFight();
    return;
  }
  if (game.phase === 'roundEnd') {
    game.phaseTimer += 1;
    stepEffects(game.combat);
    if (game.phaseTimer > 150) {
      game.round += 1;
      resetRound();
    }
    return;
  }
  if (game.phase === 'matchEnd') {
    stepEffects(game.combat);
    if (input.pressed.has('Enter') || input.pressed.has('KeyR')) {
      startMatch();
    }
  }
}

function drawTitle() {
  drawStage(ctx, game.time);
  // The two fighters face off behind the title.
  const { first, second } = freshFighters();
  first.x = 250;
  second.x = 710;
  drawFighter(ctx, first, game.time);
  drawFighter(ctx, second, game.time);

  ctx.save();
  ctx.fillStyle = 'rgba(20, 8, 24, 0.6)';
  ctx.fillRect(0, 120, ARENA.width, 210);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('EMBER CLASH', 480, 205);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('KARA, the Ember Brawler  vs  TARA, the Tide Dancer', 480, 250);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('Best of three rounds. First to two round wins takes the match.', 480, 282);
  const blink = Math.floor(game.time / 500) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 480, 318);
  }
  ctx.restore();
}

function drawControlsBar() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 8, 24, 0.75)';
  ctx.fillRect(0, ARENA.height - 26, ARENA.width, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'P1: A/D move, W jump, S crouch, F jab, G heavy, H special (50 meter)   |   ' +
    'P2: Arrows, J jab, K heavy, L special   |   Hold away from your rival to block   |   R restarts',
    480, ARENA.height - 8,
  );
  ctx.restore();
}

function render() {
  ctx.save();
  if (game.combat.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.combat.shake,
      (Math.random() - 0.5) * game.combat.shake);
  }
  drawStage(ctx, game.time);
  if (game.phase === 'title') {
    drawTitle();
    drawControlsBar();
    ctx.restore();
    return;
  }
  const { first, second, combat } = game;
  drawProjectiles(ctx, combat.projectiles);
  drawFighter(ctx, first, game.time);
  drawFighter(ctx, second, game.time);
  drawSparks(ctx, combat.sparks);
  drawFloaters(ctx, combat.floaters);
  drawHud(ctx, first, second, game.secondsLeft, [first.roundsWon, second.roundsWon]);
  if (game.banner && game.time < game.banner.until) {
    drawBanner(ctx, game.banner.text, game.banner.sub);
  }
  if (game.phase === 'matchEnd' && game.winner) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    const blink = Math.floor(game.time / 500) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR R TO FIGHT AGAIN', 480, 330);
    ctx.restore();
  }
  drawControlsBar();
  ctx.restore();
}

function loop() {
  if (!game.frozen) step();
  render();
  endFrame(input);
  requestAnimationFrame(loop);
}

// Screenshot presets freeze the frame so the capture is stable.
const shot = shotFromUrl();
if (shot === 'fight' || shot === 'ko') {
  const { first, second } = freshFighters();
  game.first = first;
  game.second = second;
  if (shot === 'fight') applyFightShot(game);
  else applyKoShot(game);
  game.frozen = true;
}

requestAnimationFrame(loop);
