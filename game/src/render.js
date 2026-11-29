// render.js — every pixel of Ember Clash is drawn in code: the fighters,
// their poses, hit sparks, projectiles, the HUD and the round banners.

import { GROUND_Y } from './fighter.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// Draw one fighter as a posed figure. f is a Fighter, t is the frame.
export function drawFighter(ctx, f, frame) {
  const d = f.def;
  const dir = f.facing;
  const cx = f.x;
  const feetY = f.y;
  const flash = f.hitFlash > 0;
  const crouch = f.state === 'crouch';
  const h = crouch ? 108 : 172;
  const hipY = feetY - (crouch ? 52 : 92);
  const headY = feetY - h + 14;
  const bob = f.state === 'idle' ? Math.sin(frame / 22 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -dir * 14 : f.state === 'block' ? -dir * 6 : dir * 4;
  const body = flash ? '#ffffff' : d.cloth;
  const dark = flash ? '#ffffff' : d.clothDark;

  ctx.save();
  // Ground shadow, so the fighter reads against the floor.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, feetY + 6, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (f.state === 'ko') {
    // Lying flat on the ground, face up.
    ctx.translate(cx, feetY - 14);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = dark;
    roundRect(ctx, -58, -16, 116, 30, 12); ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(-68, -6, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(-70, -12, 12, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = d.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30, -8); ctx.lineTo(58, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 4); ctx.lineTo(56, 14); ctx.stroke();
    ctx.restore();
    return;
  }

  const shoulderY = hipY - 42 + bob;
  const shoulderX = cx + lean;
  // Legs.
  const walkA = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const walkB = f.state === 'walk' ? Math.sin(f.walkPhase + Math.PI) * 16 : 0;
  const air = !f.onGround;
  if (crouch) {
    limb(ctx, cx - 6, hipY, cx - 26, feetY - 2, 13, dark);
    limb(ctx, cx + 6, hipY, cx + 30, feetY - 2, 13, dark);
  } else if (f.state === 'attack' && f.attack && f.attack.move.key === 'kick') {
    // Kicking leg extended forward.
    const ext = 52 + Math.min(30, f.attack.t * 6);
    limb(ctx, cx, hipY, cx + dir * ext, hipY + 6, 14, dark);
    limb(ctx, cx, hipY, cx - 12, feetY - 2, 13, dark);
  } else {
    limb(ctx, cx - 6, hipY, cx - 14 + walkA, feetY - 2, 13, dark);
    limb(ctx, cx + 6, hipY, cx + 14 + walkB, feetY - 2, 13, dark);
    if (air) { limb(ctx, cx + 6, hipY, cx + 26, feetY - 26, 12, dark); }
  }

  // Torso: robe / armour.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 24, shoulderY + 4);
  ctx.lineTo(shoulderX + 24, shoulderY + 4);
  ctx.lineTo(cx + 18, hipY + 6);
  ctx.lineTo(cx - 18, hipY + 6);
  ctx.closePath(); ctx.fill();
  // Sash.
  ctx.fillStyle = d.sash;
  ctx.fillRect(cx - 20, hipY - 8, 40, 8);
  // Trim line on the chest.
  ctx.strokeStyle = d.trim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(shoulderX - 12, shoulderY + 8); ctx.lineTo(cx, hipY - 4); ctx.stroke();

  // Back arm.
  const backArmY = shoulderY + 14;
  limb(ctx, shoulderX - dir * 4, backArmY, shoulderX - dir * 26, backArmY + 26, 10, dark);

  // Front arm, posed by state.
  const armX = shoulderX + dir * 6;
  const armY = shoulderY + 12;
  if (f.state === 'attack' && f.attack) {
    const mv = f.attack.move.key;
    if (mv === 'punch') {
      const ext = 30 + Math.min(34, f.attack.t * 8);
      limb(ctx, armX, armY, armX + dir * ext, armY - 4, 12, d.skin);
      ctx.fillStyle = d.skin;
      ctx.beginPath(); ctx.arc(armX + dir * ext, armY - 4, 9, 0, Math.PI * 2); ctx.fill();
    } else if (mv === 'special') {
      // Both hands forward, charging the projectile.
      limb(ctx, armX, armY, armX + dir * 30, armY - 2, 11, d.skin);
      limb(ctx, armX, armY + 8, armX + dir * 28, armY + 10, 11, dark);
      const glow = ctx.createRadialGradient(armX + dir * 36, armY, 2, armX + dir * 36, armY, 26);
      glow.addColorStop(0, d.specialColor);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(armX + dir * 36, armY, 26, 0, Math.PI * 2); ctx.fill();
    } else {
      limb(ctx, armX, armY, armX + dir * 22, armY + 18, 11, d.skin);
    }
  } else if (f.state === 'block') {
    limb(ctx, armX, armY, armX + dir * 26, armY - 6, 11, d.skin);
    limb(ctx, armX, armY + 8, armX + dir * 24, armY + 12, 11, dark);
  } else if (f.state === 'win') {
    limb(ctx, armX, armY, armX + dir * 10, armY - 44, 11, d.skin);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : Math.sin(frame / 20) * 3;
    limb(ctx, armX, armY, armX + dir * 14, armY + 26 + swing, 11, d.skin);
  }

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(shoulderX + lean * 0.4, headY, 16, 0, Math.PI * 2); ctx.fill();
  if (f.def.id === 'ash') {
    // Topknot and headband.
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(shoulderX + lean * 0.4, headY - 6, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.sash;
    ctx.fillRect(shoulderX - 16 + lean * 0.4, headY - 8, 32, 5);
  } else {
    // Horned helm.
    ctx.fillStyle = d.clothDark;
    ctx.beginPath(); ctx.arc(shoulderX + lean * 0.4, headY - 2, 17, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shoulderX - 14 + lean * 0.4, headY - 6); ctx.quadraticCurveTo(shoulderX - 28, headY - 22, shoulderX - 22, headY - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(shoulderX + 14 + lean * 0.4, headY - 6); ctx.quadraticCurveTo(shoulderX + 28, headY - 22, shoulderX + 22, headY - 30); ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(shoulderX + dir * 6 + lean * 0.4, headY - 1, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- HUD ----

export function drawHud(ctx, game) {
  const { p1, p2 } = game;
  bar(ctx, 60, 30, 480, 26, p1.hp / 100, p1.def.cloth, false);
  bar(ctx, 740, 30, 480, 26, p2.hp / 100, p2.def.cloth, true);
  // Names.
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.name, 60, 84);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1220, 84);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(80 + i * 26, 102, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1200 - i * 26, 102, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, 600, 18, 80, 64, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, game.timer)), 640, 64);
  // Meter bars (special).
  meter(ctx, 60, 118, 240, 10, p1.meter / 100, p1.def.specialColor, false);
  meter(ctx, 980, 118, 240, 10, p2.meter / 100, p2.def.specialColor, true);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.def.specialColor;
  ctx.fillText(p1.def.specialName.toUpperCase(), 60, 146);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.def.specialColor;
  ctx.fillText(p2.def.specialName.toUpperCase(), 1220, 146);
  // Controls hint during fight.
  if (game.phase === 'fight' && game.frame < 240) {
    ctx.font = '16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 640, 780);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special', 640, 758);
  }
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 8); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffe27a');
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#a11');
  ctx.fillStyle = grad;
  if (flip) { roundRect(ctx, x + w - fw, y, fw, h, 5); } else { roundRect(ctx, x, y, fw, h, 5); }
  ctx.fill();
  // Low-health flash.
  if (frac < 0.25) {
    ctx.fillStyle = `rgba(255,40,40,${0.25 + 0.2 * Math.sin(Date.now() / 150)})`;
    if (flip) roundRect(ctx, x + w - fw, y, fw, h, 5); else roundRect(ctx, x, y, fw, h, 5);
    ctx.fill();
  }
}

function meter(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
  ctx.fillStyle = '#12202e';
  roundRect(ctx, x, y, w, h, 3); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) roundRect(ctx, x + w - fw, y, fw, h, 3); else roundRect(ctx, x, y, fw, h, 3);
  ctx.fill();
  if (frac >= 0.5) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    if (flip) roundRect(ctx, x + w - fw, y, fw, h, 3); else roundRect(ctx, x, y, fw, h, 3);
    ctx.stroke();
  }
}

// ---- Effects ----

export function drawProjectiles(ctx, game) {
  for (const p of game.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 46);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, p.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
    // Trail.
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(p.x - p.vx * 2, p.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x - p.vx * 3.5, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.globalAlpha = a;
    if (pt.kind === 'spark') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const len = 14 + (1 - a) * 18;
      ctx.beginPath();
      ctx.moveTo(pt.x - pt.vx * 0.4, pt.y - pt.vy * 0.4);
      ctx.lineTo(pt.x - pt.vx * 0.4 + pt.dx * len, pt.y - pt.vy * 0.4 + pt.dy * len);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * a + 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function spawnSparks(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = 3 + Math.random() * 7;
    game.particles.push({
      kind: 'spark', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2,
      dx: Math.cos(ang), dy: Math.sin(ang), color, life: 14 + Math.random() * 10, max: 24, r: 3,
    });
  }
}

export function spawnDust(game, x, y, n) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 8,
      vx: (Math.random() - 0.5) * 2, vy: -0.5 - Math.random(), dx: 0, dy: 0,
      color: 'rgba(200,180,150,0.8)', life: 20 + Math.random() * 12, max: 32, r: 3 + Math.random() * 3,
    });
  }
}

// ---- Banners ----

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 300, 1280, 130);
  ctx.fillStyle = color || '#ffd23f';
  ctx.font = 'bold 84px Arial Black, Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(text, 640, 372);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(sub, 640, 412);
  }
  ctx.restore();
}
