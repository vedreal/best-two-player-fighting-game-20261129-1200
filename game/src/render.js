// Everything the player sees: the sunset rooftop stage, the two fighters
// drawn as vector figures with distinct silhouettes, hit sparks, and the
// health, meter and round HUD. No image files: every pixel is drawn here.

import { ARENA } from './config.js';

// Draw one fighter. The pose follows the fighter's state, so a jab, a
// sweep, a block and a KO all read at a glance. Proportions are built
// from the fighter's own height, so Kara stands taller than Tara.
export function drawFighter(ctx, fighter, time) {
  const p = fighter.def.palette;
  const h = fighter.def.height;
  const floor = ARENA.groundY + fighter.y;
  const facing = fighter.facing;
  const flash = fighter.hitFlash > 0;

  ctx.save();
  ctx.translate(fighter.x, floor);
  ctx.scale(facing, 1);
  if (fighter.crouching) {
    ctx.translate(0, 14);
    ctx.scale(1, 0.86);
  }

  // Shadow on the floor.
  ctx.fillStyle = 'rgba(20, 8, 24, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, fighter.def.width * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = fighter.state === 'idle' ? Math.sin(time / 300) * 2 : 0;
  const headCY = -(h - 15) + bob;
  const shoulderY = -(h - 34) + bob;
  const hipY = -44 + bob;

  const body = flash ? '#ffffff' : p.cloth;
  const dark = flash ? '#ffe9e9' : p.clothDark;
  const skin = flash ? '#ffffff' : p.skin;

  if (fighter.ko) {
    drawDownedFighter(ctx, p, skin);
    ctx.restore();
    return;
  }

  // Back leg and arm first, so the front limbs overlap them.
  drawLimb(ctx, -14, hipY + 6, -26, -6, 9, dark);
  drawLimb(ctx, 4, shoulderY + 4, 20, shoulderY + 26, 9, dark);

  // Torso: a wide robe for Tara, a tight vest for Kara.
  ctx.fillStyle = body;
  ctx.beginPath();
  if (fighter.def.id === 'tara') {
    ctx.moveTo(-22, shoulderY - 4);
    ctx.quadraticCurveTo(0, shoulderY - 12, 22, shoulderY - 4);
    ctx.lineTo(30, hipY);
    ctx.lineTo(-30, hipY);
    ctx.closePath();
  } else {
    ctx.moveTo(-18, shoulderY - 4);
    ctx.quadraticCurveTo(0, shoulderY - 12, 18, shoulderY - 4);
    ctx.lineTo(16, hipY);
    ctx.lineTo(-16, hipY);
    ctx.closePath();
  }
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = p.trim;
  ctx.fillRect(-19, hipY - 10, 38, 5);
  ctx.fillStyle = dark;
  ctx.fillRect(-19, hipY - 5, 38, 3);

  // Head with each fighter's own silhouette.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4, headCY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (fighter.def.id === 'kara') {
    // A spiky flame crest.
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.moveTo(-12, headCY - 6);
    ctx.lineTo(-4, headCY - 30);
    ctx.lineTo(2, headCY - 14);
    ctx.lineTo(10, headCY - 32);
    ctx.lineTo(14, headCY - 12);
    ctx.lineTo(20, headCY - 18);
    ctx.lineTo(18, headCY + 2);
    ctx.lineTo(-12, headCY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(-2, headCY - 22);
    ctx.lineTo(4, headCY - 34);
    ctx.lineTo(8, headCY - 20);
    ctx.closePath();
    ctx.fill();
  } else {
    // A topknot and a long braid.
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(2, headCY - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-12, headCY - 10, 26, 9);
    ctx.beginPath();
    ctx.moveTo(-12, headCY - 4);
    ctx.quadraticCurveTo(-26, headCY + 22, -18, headCY + 44);
    ctx.quadraticCurveTo(-10, headCY + 22, -6, headCY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.trim;
    ctx.fillRect(-13, headCY - 12, 28, 3);
  }
  // Eye, looking toward the opponent.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(12, headCY - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();

  drawAttackLimbs(ctx, fighter, p, skin, dark, shoulderY, hipY);
  ctx.restore();
}

function drawLimb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawAttackLimbs(ctx, fighter, p, skin, dark, shoulderY, hipY) {
  const kind = fighter.attack ? fighter.def.moves[fighter.attack.name].kind : null;
  const active = fighter.state === 'attack';
  // Front arm: extended during a punch or palm, tucked otherwise.
  if (active && (kind === 'punch' || kind === 'palm' || kind === 'elbow')) {
    const reach = kind === 'elbow' ? 44 : 58;
    drawLimb(ctx, 6, shoulderY + 4, 6 + reach, shoulderY + 6, 10, skin);
    ctx.fillStyle = p.trim;
    ctx.beginPath();
    ctx.arc(6 + reach, shoulderY + 6, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighter.blocking) {
    drawLimb(ctx, 6, shoulderY + 4, 26, shoulderY + 18, 10, skin);
    drawLimb(ctx, 2, shoulderY + 6, 24, shoulderY - 2, 10, skin);
  } else {
    drawLimb(ctx, 6, shoulderY + 4, 24, shoulderY + 22, 9, skin);
  }
  // Front leg: swept wide for Tara's sweep, planted otherwise.
  if (active && kind === 'sweep') {
    drawLimb(ctx, 8, hipY, 62, -4, 10, dark);
  } else if (active && kind === 'emberRush') {
    drawLimb(ctx, 8, hipY, 40, -2, 10, dark);
    drawLimb(ctx, -6, hipY, -30, -2, 10, dark);
  } else if (fighter.state === 'walk') {
    drawLimb(ctx, 8, hipY, 26, -2, 10, dark);
  } else {
    drawLimb(ctx, 8, hipY, 18, -2, 10, dark);
  }
  // Special effects on the hands.
  if (active && kind === 'emberRush') {
    ctx.fillStyle = 'rgba(255, 122, 26, 0.85)';
    ctx.beginPath();
    ctx.arc(52, shoulderY + 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(52, shoulderY + 6, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (active && kind === 'iceShard') {
    ctx.fillStyle = 'rgba(155, 231, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(52, shoulderY + 6, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDownedFighter(ctx, p, skin) {
  ctx.fillStyle = p.cloth;
  ctx.beginPath();
  ctx.ellipse(-6, -12, 52, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(44, -14, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(42, -24, 9, 0, Math.PI * 2);
  ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(44 + Math.cos(a) * 22, -34 + Math.sin(a) * 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The rooftop stage: a warm sunset, a low sun, far rooftops and a
// wooden platform with two burning braziers.
export function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#2b1b4d');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Sun.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(480, 300, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.35)';
  ctx.beginPath();
  ctx.arc(480, 300, 92, 0, Math.PI * 2);
  ctx.fill();

  // Far rooftops.
  ctx.fillStyle = '#3a2150';
  const roofs = [[0, 330, 150, 90], [140, 300, 180, 120], [320, 340, 130, 80],
    [620, 315, 170, 105], [790, 345, 170, 75]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + w / 2, y - 26);
    ctx.lineTo(x + w + 8, y);
    ctx.closePath();
    ctx.fill();
  }
  // Windows glowing in the dusk.
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 26; i++) {
    const x = 30 + ((i * 67) % 900);
    const y = 320 + ((i * 37) % 70);
    if ((i % 3) !== 0) ctx.fillRect(x, y, 7, 9);
  }

  // Wooden platform.
  ctx.fillStyle = '#6b3f22';
  ctx.fillRect(24, ARENA.groundY, 912, 88);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(24, ARENA.groundY, 912, 10);
  ctx.strokeStyle = 'rgba(40, 18, 8, 0.6)';
  ctx.lineWidth = 2;
  for (let x = 120; x < 960; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY + 10);
    ctx.lineTo(x, ARENA.groundY + 88);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d2412';
  ctx.fillRect(24, ARENA.groundY + 82, 912, 6);

  // Braziers at both ends, flames flickering.
  drawBrazier(ctx, 70, ARENA.groundY, time);
  drawBrazier(ctx, 890, ARENA.groundY, time);
}

function drawBrazier(ctx, x, groundY, time) {
  const flick = Math.sin(time / 90 + x) * 4;
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x - 14, groundY - 26, 28, 26);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x - 11, groundY - 26);
  ctx.quadraticCurveTo(x - 14, groundY - 48 + flick, x, groundY - 58 + flick);
  ctx.quadraticCurveTo(x + 14, groundY - 48 + flick, x + 11, groundY - 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x - 5, groundY - 26);
  ctx.quadraticCurveTo(x - 6, groundY - 40 + flick, x, groundY - 46 + flick);
  ctx.quadraticCurveTo(x + 6, groundY - 40 + flick, x + 5, groundY - 26);
  ctx.closePath();
  ctx.fill();
}

export function drawSparks(ctx, sparks) {
  for (const spark of sparks) {
    const t = spark.life / spark.maxLife;
    const size = 6 + (1 - t) * 26;
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.globalAlpha = t;
    ctx.fillStyle = spark.kind === 'block' ? '#9be7ff' : '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (1 - t);
      const r = i % 2 === 0 ? size : size * 0.45;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawProjectiles(ctx, projectiles) {
  for (const shard of projectiles) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.vx > 0 ? 0 : Math.PI);
    ctx.fillStyle = '#b8f1ff';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// Health bars, names, round pips, the timer and the meter bars.
export function drawHud(ctx, first, second, secondsLeft, roundWins) {
  ctx.save();
  drawHealthBar(ctx, 40, 26, 360, first, true);
  drawHealthBar(ctx, 560, 26, 360, second, false);
  // Timer.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(480, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(secondsLeft), 480, 46);
  // Round pips under each health bar.
  drawRoundPips(ctx, 40, 74, roundWins[0]);
  drawRoundPips(ctx, 920, 74, roundWins[1], true);
  // Meters.
  drawMeter(ctx, 40, 94, first);
  drawMeter(ctx, 920, 94, second, true);
  ctx.restore();
}

function drawHealthBar(ctx, x, y, width, fighter, leftAligned) {
  ctx.fillStyle = 'rgba(20, 8, 24, 0.7)';
  ctx.fillRect(x - 3, y - 3, width + 6, 26);
  const ratio = Math.max(0, fighter.health / 100);
  const grad = ctx.createLinearGradient(x, y, x + width, y);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  if (leftAligned) {
    ctx.fillRect(x, y, width * ratio, 20);
  } else {
    ctx.fillRect(x + width * (1 - ratio), y, width * ratio, 20);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = leftAligned ? 'left' : 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(fighter.def.name, leftAligned ? x : x + width, y + 38);
}

function drawRoundPips(ctx, x, y, wins, rightAligned = false) {
  for (let i = 0; i < 2; i++) {
    const px = rightAligned ? x - i * 22 : x + i * 22;
    ctx.fillStyle = i < wins ? '#ffd23f' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(px - (rightAligned ? 8 : 0) + (rightAligned ? 0 : 8), y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMeter(ctx, x, y, fighter, rightAligned = false) {
  const width = 180;
  const bx = rightAligned ? x - width : x;
  ctx.fillStyle = 'rgba(20, 8, 24, 0.7)';
  ctx.fillRect(bx - 2, y - 2, width + 4, 12);
  const ratio = fighter.meter / 100;
  ctx.fillStyle = fighter.meter >= 50 ? '#37d6ff' : '#2b6f8e';
  if (rightAligned) {
    ctx.fillRect(bx + width * (1 - ratio), y, width * ratio, 8);
  } else {
    ctx.fillRect(bx, y, width * ratio, 8);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px sans-serif';
  ctx.textAlign = rightAligned ? 'right' : 'left';
  if (fighter.meter >= 50) {
    ctx.fillText('SPECIAL READY', rightAligned ? x : x, y + 24);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('special needs 50 meter', rightAligned ? x : x, y + 24);
  }
}

export function drawBanner(ctx, text, subtext) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20, 8, 24, 0.55)';
  ctx.fillRect(0, 190, ARENA.width, 120);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(text, 480, 240);
  if (subtext) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subtext, 480, 288);
  }
  ctx.restore();
}

export function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (40 - f.life));
  }
  ctx.restore();
}
