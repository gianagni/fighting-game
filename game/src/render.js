// All canvas drawing for Ember Clash: the rooftop stage, the two fighters,
// particles, the HUD and the screens. Nothing here changes game state.

import { VIEW_W, VIEW_H, FLOOR_Y, MAX_HP } from './config.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- stage ----

export function drawStage(ctx, frame) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#241640');
  sky.addColorStop(0.55, '#5b2a52');
  sky.addColorStop(0.85, '#c65a3c');
  sky.addColorStop(1, '#ff8c4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 4);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(1020, 430, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 130, 0.35)';
  ctx.beginPath();
  ctx.arc(1020, 430, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(60, 30, 70, 0.5)';
  for (let i = 0; i < 4; i++) {
    const cx = ((frame * 0.12 + i * 340) % 1500) - 120;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 6, 70, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // City skyline, far then near, with lit windows. Buildings stand on the
  // horizon line and the rooftop floor covers their feet.
  drawSkyline(ctx, 0.35, '#3a2350', 120, 26);
  drawSkyline(ctx, 0.6, '#2c1a3e', 190, 40);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
  for (let i = 0; i < 46; i++) {
    const wx = (i * 97 + 53) % 1240 + 20;
    const wy = 430 + ((i * 61) % 90);
    if ((i * 7) % 3 === 0) ctx.fillRect(wx, wy, 5, 7);
  }

  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floor.addColorStop(0, '#4a3448');
  floor.addColorStop(1, '#241a26');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const x = i * 160;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 60, VIEW_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 42);
  ctx.lineTo(VIEW_W, FLOOR_Y + 42);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 140, 74, 0.16)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);

  // Lantern poles at both edges, swaying gently, with warm glow.
  drawLantern(ctx, 60, frame, 1);
  drawLantern(ctx, VIEW_W - 60, frame, -1);
  // String lights across the top.
  ctx.strokeStyle = 'rgba(20, 10, 25, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(VIEW_W / 2, 90, VIEW_W, 30);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const lx = t * VIEW_W;
    const ly = 30 + Math.sin(t * Math.PI) * 60;
    const flicker = 0.75 + 0.25 * Math.sin(frame * 0.08 + i * 1.7);
    ctx.fillStyle = i % 2 === 0 ? `rgba(255, 190, 90, ${flicker})` : `rgba(255, 120, 90, ${flicker})`;
    ctx.beginPath();
    ctx.arc(lx, ly + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkyline(ctx, seed, color, maxH, step) {
  ctx.fillStyle = color;
  let x = -20;
  let i = 0;
  while (x < VIEW_W + 40) {
    const w = 50 + ((i * 37 + seed * 91) % 70);
    const h = 60 + ((i * 53 + seed * 47) % maxH);
    ctx.fillRect(x, FLOOR_Y - h, w, h);
    x += w + step * 0.4;
    i += 1;
  }
}

function drawLantern(ctx, x, frame, dir) {
  const sway = Math.sin(frame * 0.02 + x) * 4;
  ctx.strokeStyle = '#1c1020';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, FLOOR_Y - 260);
  ctx.lineTo(x, FLOOR_Y);
  ctx.stroke();
  ctx.strokeStyle = '#1c1020';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, FLOOR_Y - 260);
  ctx.lineTo(x + dir * 46, FLOOR_Y - 250);
  ctx.stroke();
  const lx = x + dir * 46 + sway;
  const ly = FLOOR_Y - 224;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 60);
  glow.addColorStop(0, 'rgba(255, 170, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 60, ly - 60, 120, 120);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(lx - 16, ly - 26, 32, 6);
  ctx.fillRect(lx - 16, ly + 20, 32, 6);
  ctx.fillStyle = '#7a1f0a';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', lx, ly + 5);
}

// ---- fighters ----

export function drawFighter(ctx, f, frame) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    drawKoFighter(ctx, f);
    ctx.restore();
    return;
  }
  ctx.scale(f.facing, 1);
  const flash = f.flash > 0;
  const pal = flash
    ? { skin: '#ffffff', hair: '#ffffff', primary: '#ffffff', secondary: '#ffffff', dark: '#dddddd', sash: '#ffffff' }
    : f.def;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.09 + f.x) * 2 : 0;
  const crouched = f.state === 'crouch';
  const hipY = (crouched ? -46 : -78) + bob * 0.4;
  const shoulderY = (crouched ? -104 : -140) + bob;
  const headY = (crouched ? -126 : -162) + bob;
  const lean = f.state === 'hit' ? -10 : f.state === 'attack' && f.move === 'heavy' ? 8 : 0;

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 0.35) * 16 : 0;
  const legSpread = crouched ? 20 : 14;
  if (f.state === 'attack' && f.move === 'kick') {
    limb(ctx, 0, hipY, -14, 0, 13, pal.dark);
    const ext = 46 + Math.min(46, (f.frame - 10) * 8);
    limb(ctx, 0, hipY, ext * 0.6, hipY + 34, 13, pal.skin);
    limb(ctx, ext * 0.6, hipY + 34, 96, -96, 12, pal.skin);
    ctx.fillStyle = pal.secondary;
    ctx.beginPath();
    ctx.arc(96, -96, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'jump') {
    limb(ctx, 0, hipY, 16, -28, 13, pal.dark);
    limb(ctx, 16, -28, 26, -6, 12, pal.skin);
    limb(ctx, 0, hipY, -12, -30, 13, pal.dark);
    limb(ctx, -12, -30, -22, -8, 12, pal.skin);
  } else {
    limb(ctx, 0, hipY, legSpread + walkSwing, 0, 13, pal.dark);
    limb(ctx, 0, hipY, -legSpread - walkSwing, 0, 13, pal.dark);
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(legSpread + walkSwing, -4, 12, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(-legSpread - walkSwing, -4, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso: gi top with a V opening and a sash belt.
  ctx.save();
  ctx.translate(lean, 0);
  ctx.fillStyle = pal.primary;
  ctx.beginPath();
  ctx.moveTo(-20, shoulderY + 6);
  ctx.lineTo(20, shoulderY + 6);
  ctx.lineTo(24, hipY + 4);
  ctx.lineTo(-24, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.moveTo(-8, shoulderY + 6);
  ctx.lineTo(8, shoulderY + 6);
  ctx.lineTo(0, shoulderY + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.sash;
  ctx.fillRect(-25, hipY - 2, 50, 10);
  ctx.fillStyle = pal.secondary;
  ctx.fillRect(-25, hipY - 2, 50, 3);

  // Arms by pose.
  const shoulderX = 2;
  const guardF = [26, shoulderY + 22];
  const guardB = [12, shoulderY + 32];
  if (f.state === 'attack' && f.move === 'jab') {
    limb(ctx, shoulderX, shoulderY + 10, 30, shoulderY + 14, 12, pal.primary);
    limb(ctx, 30, shoulderY + 14, 62, shoulderY + 12, 11, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, guardB[0] - 8, guardB[1], 12, pal.primary);
  } else if (f.state === 'attack' && f.move === 'heavy') {
    limb(ctx, shoulderX, shoulderY + 10, 34, shoulderY + 4, 13, pal.primary);
    limb(ctx, 34, shoulderY + 4, 72, shoulderY + 18, 12, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, -16, shoulderY + 30, 12, pal.primary);
  } else if (f.state === 'attack' && f.move === 'special') {
    limb(ctx, shoulderX, shoulderY + 10, 34, shoulderY + 6, 12, pal.primary);
    limb(ctx, 34, shoulderY + 6, 60, shoulderY + 8, 11, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, 30, shoulderY + 26, 12, pal.primary);
    limb(ctx, 30, shoulderY + 26, 56, shoulderY + 28, 11, pal.skin);
    const glow = ctx.createRadialGradient(76, shoulderY + 16, 2, 76, shoulderY + 16, 42);
    glow.addColorStop(0, f.defId === 'raka' ? 'rgba(255, 180, 60, 0.95)' : 'rgba(140, 230, 255, 0.95)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(76, shoulderY + 16, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(76, shoulderY + 16, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, shoulderX, shoulderY + 10, 26, shoulderY + 12, 12, pal.primary);
    limb(ctx, 26, shoulderY + 12, 34, shoulderY + 30, 11, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, 20, shoulderY + 28, 12, pal.primary);
    limb(ctx, 20, shoulderY + 28, 30, shoulderY + 40, 11, pal.skin);
  } else if (f.state === 'hit') {
    limb(ctx, shoulderX, shoulderY + 10, 26, shoulderY - 8, 11, pal.primary);
    limb(ctx, -shoulderX, shoulderY + 10, -20, shoulderY - 4, 11, pal.primary);
  } else if (f.state === 'win') {
    limb(ctx, shoulderX, shoulderY + 10, 30, shoulderY - 44, 12, pal.primary);
    limb(ctx, 30, shoulderY - 44, 34, shoulderY - 62, 11, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, -10, shoulderY + 34, 12, pal.primary);
  } else {
    limb(ctx, shoulderX, shoulderY + 10, 16, shoulderY + 14, 12, pal.primary);
    limb(ctx, 16, shoulderY + 14, guardF[0], guardF[1], 11, pal.skin);
    limb(ctx, -shoulderX, shoulderY + 10, 4, shoulderY + 18, 12, pal.primary);
    limb(ctx, 4, shoulderY + 18, guardB[0], guardB[1], 11, pal.skin);
  }

  // Head, hair and face.
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(2 + lean * 0.4, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.hair;
  if (f.defId === 'raka') {
    ctx.beginPath();
    ctx.moveTo(-14, headY - 4);
    ctx.lineTo(-18, headY - 26);
    ctx.lineTo(-8, headY - 16);
    ctx.lineTo(-2, headY - 30);
    ctx.lineTo(6, headY - 16);
    ctx.lineTo(14, headY - 24);
    ctx.lineTo(18, headY - 6);
    ctx.lineTo(10, headY - 12);
    ctx.lineTo(-8, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.secondary;
    ctx.fillRect(-15, headY - 12, 34, 5);
    const wave = Math.sin(frame * 0.15) * 3;
    ctx.strokeStyle = pal.secondary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 10);
    ctx.quadraticCurveTo(-26, headY - 2 + wave, -30, headY + 12 + wave);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, headY - 4, 17, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, headY - 6);
    ctx.quadraticCurveTo(-34, headY - 20, -38, headY + 8);
    ctx.quadraticCurveTo(-30, headY + 26, -34, headY + 48);
    ctx.lineTo(-24, headY + 44);
    ctx.quadraticCurveTo(-20, headY + 10, -12, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.sash;
    ctx.fillRect(-15, headY - 12, 34, 5);
  }
  ctx.fillStyle = '#1c1020';
  ctx.beginPath();
  ctx.arc(10 + lean * 0.4, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawKoFighter(ctx, f) {
  const pal = f.def;
  ctx.save();
  ctx.translate(0, -16);
  ctx.rotate(f.facing > 0 ? -0.12 : 0.12);
  ctx.fillStyle = pal.primary;
  rrect(ctx, -58, -22, 92, 30, 12);
  ctx.fill();
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(-68, -8, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.hair;
  if (f.defId === 'raka') {
    ctx.beginPath();
    ctx.moveTo(-80, -14);
    ctx.lineTo(-88, -30);
    ctx.lineTo(-76, -22);
    ctx.lineTo(-68, -34);
    ctx.lineTo(-60, -20);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-84, -6, 16, 8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(30, -10);
  ctx.lineTo(62, -18);
  ctx.moveTo(30, 4);
  ctx.lineTo(58, 8);
  ctx.stroke();
  ctx.fillStyle = pal.sash;
  ctx.fillRect(-14, -24, 10, 34);
  ctx.restore();
}

// ---- particles and floating numbers ----

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const t = p.life / p.maxLife;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = t;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = p.angle + (i * Math.PI) / 3;
        const r = p.size * (1.6 - t);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * t + 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = t * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.5 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = t;
      ctx.lineWidth = 4 * t + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t) + 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'burst') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      g.addColorStop(0.4, p.color);
      g.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.globalAlpha = t;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawNumbers(ctx, numbers) {
  ctx.textAlign = 'center';
  for (const n of numbers) {
    const t = n.life / n.maxLife;
    ctx.globalAlpha = Math.min(1, t * 1.5);
    ctx.font = '900 30px sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1c1020';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function healthBar(ctx, x, y, w, h, frac, shownFrac, color, flip) {
  ctx.save();
  // A flipped bar drains toward the centre: anchor the transform at the
  // bar's right edge so the mirrored bar still occupies [x, x + w].
  ctx.translate(flip ? x + w : x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 8, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const inner = (v) => {
    const bw = (w - 16) * Math.max(0, Math.min(1, v));
    ctx.beginPath();
    ctx.moveTo(8, 4);
    ctx.lineTo(8 + bw, 4);
    ctx.lineTo(8 + bw - 4, h - 4);
    ctx.lineTo(8, h - 4);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#ffffff';
  inner(shownFrac);
  ctx.fillStyle = color;
  inner(frac);
  ctx.restore();
}

export function drawHud(ctx, game) {
  const p1 = game.p1;
  const p2 = game.p2;
  ctx.textAlign = 'left';
  ctx.font = '900 22px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1c1020';
  ctx.strokeText(p1.def.name, 60, 28);
  ctx.fillText(p1.def.name, 60, 28);
  ctx.textAlign = 'right';
  ctx.strokeText(p2.def.name, VIEW_W - 60, 28);
  ctx.fillText(p2.def.name, VIEW_W - 60, 28);

  healthBar(ctx, 60, 38, 500, 26, p1.hp / MAX_HP, p1.shownHp / MAX_HP, '#ff5a3c', false);
  healthBar(ctx, VIEW_W - 560, 38, 500, 26, p2.hp / MAX_HP, p2.shownHp / MAX_HP, '#2ec4e6', true);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(76 + i * 26, 82, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#1c1020';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(VIEW_W - 76 - i * 26, 82, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.stroke();
  }

  // Timer.
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 34, 34);
  ctx.lineTo(VIEW_W / 2 + 34, 34);
  ctx.lineTo(VIEW_W / 2 + 24, 74);
  ctx.lineTo(VIEW_W / 2 - 24, 74);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 30px sans-serif';
  ctx.fillStyle = game.timerFrames <= 600 ? '#ff5a3c' : '#ffffff';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timerFrames / 60))), VIEW_W / 2, 66);

  // Meter bars.
  drawMeter(ctx, 60, VIEW_H - 44, p1, '#ff8c4a', false);
  drawMeter(ctx, VIEW_W - 360, VIEW_H - 44, p2, '#7fe3d0', true);
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1  F jab  G heavy  H kick  R special', 60, VIEW_H - 52);
  ctx.textAlign = 'right';
  ctx.fillText('P2  , jab  . heavy  / kick  Enter special', VIEW_W - 60, VIEW_H - 52);
}

function drawMeter(ctx, x, y, f, color, flip) {
  const w = 300;
  const h = 14;
  ctx.fillStyle = 'rgba(10, 6, 16, 0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  const frac = f.meter / 100;
  ctx.fillStyle = frac >= 0.5 ? color : '#8a7a8c';
  const bw = (w - 4) * frac;
  if (flip) ctx.fillRect(x + w - 2 - bw, y + 2, bw, h - 4);
  else ctx.fillRect(x + 2, y + 2, bw, h - 4);
  if (frac >= 0.5) {
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillStyle = '#ffd23f';
    // Below the meter: the controls hint sits just above it.
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y + 28);
  }
}

export function drawBanner(ctx, text, sub, progress) {
  const scale = progress < 0.15 ? 0.6 + (progress / 0.15) * 0.4 : 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1c1020';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = '700 28px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

// ---- title and help screens ----

export function drawTitle(ctx, game, mouseX, mouseY) {
  ctx.fillStyle = 'rgba(16, 8, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 110px sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#1c1020';
  ctx.strokeText('EMBER CLASH', VIEW_W / 2, 150);
  const grad = ctx.createLinearGradient(0, 60, 0, 150);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(0.5, '#ff8c4a');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
  ctx.font = '700 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeText('ROOFTOP RUMBLE  -  A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 192);
  ctx.fillText('ROOFTOP RUMBLE  -  A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 192);

  // The two fighters face off above the menu.
  drawFighter(ctx, game.p1, game.frame);
  drawFighter(ctx, game.p2, game.frame);

  const buttons = [
    { label: '2 PLAYERS  -  Enter', y: 520, w: 340, action: '2p' },
    { label: 'VS CPU  -  C', y: 580, w: 340, action: 'cpu' },
    { label: 'HOW TO PLAY  -  H', y: 640, w: 340, action: 'howto' },
  ];
  for (const b of buttons) {
    const x = VIEW_W / 2 - b.w / 2;
    const hover = mouseX >= x && mouseX <= x + b.w && mouseY >= b.y && mouseY <= b.y + 44;
    ctx.fillStyle = hover ? '#ff5a3c' : 'rgba(10, 6, 16, 0.8)';
    rrect(ctx, x, b.y, b.w, 44, 8);
    ctx.fill();
    ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '800 20px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.label, VIEW_W / 2, b.y + 29);
    b.x = x;
  }
  game.titleButtons = buttons;
  ctx.font = '400 15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Best of 3 rounds. First to 2 round wins. Hold back to block. M mutes sound.', VIEW_W / 2, 700);
}

export function drawHowTo(ctx) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 44px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 90);
  const rows = [
    ['Move', 'A / D', 'Arrow Left / Right'],
    ['Jump', 'W', 'Arrow Up'],
    ['Crouch', 'S', 'Arrow Down'],
    ['Block', 'Hold A (away)', 'Hold Arrow (away)'],
    ['Jab - fast, short', 'F', ','],
    ['Heavy - slow, hard', 'G', '.'],
    ['Kick - long reach', 'H', '/'],
    ['Special - costs 50 meter', 'R', 'Enter'],
    ['Start / rematch', 'Enter', 'Enter'],
    ['Mute sound', 'M', 'M'],
  ];
  ctx.font = '700 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Action', 300, 150);
  ctx.fillText('Player 1 (Raka)', 560, 150);
  ctx.fillText('Player 2 (Tirta)', 860, 150);
  ctx.font = '400 20px sans-serif';
  rows.forEach((r, i) => {
    const y = 190 + i * 38;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0)';
    ctx.fillRect(280, y - 26, 760, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(r[0], 300, y);
    ctx.fillText(r[1], 560, y);
    ctx.fillText(r[2], 860, y);
  });
  ctx.textAlign = 'center';
  ctx.font = '700 20px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Meter builds when you hit, block or take a hit. A full bar means a special is ready.', VIEW_W / 2, 580);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press H or click anywhere to go back.', VIEW_W / 2, 620);
}
