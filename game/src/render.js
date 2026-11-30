// render.js — every pixel of Ember Clash is drawn in code: the fighters
// (big, shaded, each with a weapon), their poses, hit sparks, projectiles,
// the HUD and the round banners.

import { GROUND_Y } from './fighter.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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

// ---- Fighters: big volumetric bodies, shaded robes, visible weapons ----

export function drawFighter(ctx, f, frame) {
  const d = f.def;
  const dir = f.facing;
  const cx = f.x;
  const feetY = f.y;
  const flash = f.hitFlash > 0;
  const crouch = f.state === 'crouch';
  const h = crouch ? 128 : 200;
  const hipY = feetY - (crouch ? 56 : 96);
  const headY = feetY - h + 18;
  const bob = f.state === 'idle' ? Math.sin(frame / 22 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -dir * 16 : f.state === 'block' ? -dir * 7 : dir * 5;
  const body = flash ? '#ffffff' : d.cloth;
  const dark = flash ? '#ffffff' : d.clothDark;
  const skin = flash ? '#ffffff' : d.skin;

  ctx.save();
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, feetY + 7, 46, 9, 0, 0, Math.PI * 2); ctx.fill();

  // Special-ready aura: a pulsing ring when the meter is full.
  if (f.meter >= 50 && f.state !== 'ko') {
    const pulse = 0.25 + 0.12 * Math.sin(frame / 8);
    ctx.strokeStyle = d.specialColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, feetY - 100, 62, 108, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (f.state === 'ko') {
    // Lying flat on the ground, face up, weapon dropped beside.
    ctx.translate(cx, feetY - 16);
    ctx.rotate(dir * 0.05);
    ctx.fillStyle = dark;
    roundRect(ctx, -66, -18, 132, 34, 14); ctx.fill();
    ctx.fillStyle = body;
    roundRect(ctx, -66, -18, 132, 16, 14); ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(-78, -8, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(-80, -15, 13, Math.PI, Math.PI * 2); ctx.fill();
    limb(ctx, 34, -8, 66, -26, 10, skin);
    limb(ctx, 34, 6, 62, 18, 10, skin);
    ctx.restore();
    return;
  }

  const shoulderY = hipY - 48 + bob;
  const shoulderX = cx + lean;
  const walkA = f.state === 'walk' ? Math.sin(f.walkPhase) * 20 : 0;
  const walkB = f.state === 'walk' ? Math.sin(f.walkPhase + Math.PI) * 20 : 0;
  const air = !f.onGround;

  // ---- Legs ----
  if (crouch) {
    limb(ctx, cx - 8, hipY, cx - 30, feetY - 4, 16, dark);
    limb(ctx, cx + 8, hipY, cx + 34, feetY - 4, 16, dark);
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(cx - 32, feetY - 2, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 36, feetY - 2, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'attack' && f.attack && f.attack.move.key === 'kick') {
    // Kicking leg extended forward, standing leg planted.
    const ext = 62 + Math.min(38, f.attack.t * 7);
    limb(ctx, cx, hipY, cx + dir * ext, hipY + 14, 16, dark);
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(cx + dir * ext, hipY + 16, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
    limb(ctx, cx, hipY, cx - 14, feetY - 4, 15, dark);
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(cx - 16, feetY - 2, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (air) {
    limb(ctx, cx - 6, hipY, cx - 20, feetY - 34, 15, dark);
    limb(ctx, cx + 6, hipY, cx + 30, feetY - 30, 15, dark);
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(cx - 22, feetY - 32, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 32, feetY - 28, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    limb(ctx, cx - 8, hipY, cx - 18 + walkA, feetY - 4, 16, dark);
    limb(ctx, cx + 8, hipY, cx + 18 + walkB, feetY - 4, 16, dark);
    ctx.fillStyle = '#241a14';
    ctx.beginPath(); ctx.ellipse(cx - 18 + walkA, feetY - 2, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 18 + walkB, feetY - 2, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ---- Torso: shaded robe with a vertical gradient ----
  const torsoGrad = ctx.createLinearGradient(shoulderX, shoulderY, cx, hipY);
  torsoGrad.addColorStop(0, body);
  torsoGrad.addColorStop(1, dark);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 28, shoulderY + 4);
  ctx.lineTo(shoulderX + 28, shoulderY + 4);
  ctx.lineTo(cx + 22, hipY + 8);
  ctx.lineTo(cx - 22, hipY + 8);
  ctx.closePath(); ctx.fill();
  // Chest highlight.
  ctx.fillStyle = flash ? '#ffffff' : 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY + 8);
  ctx.lineTo(shoulderX + 6, shoulderY + 8);
  ctx.lineTo(cx + 2, hipY - 2);
  ctx.lineTo(cx - 14, hipY - 2);
  ctx.closePath(); ctx.fill();
  // Sash belt.
  ctx.fillStyle = d.sash;
  ctx.fillRect(cx - 24, hipY - 8, 48, 9);
  ctx.fillStyle = flash ? '#ffffff' : d.accent;
  ctx.fillRect(cx - 4, hipY - 8, 8, 9);
  // Shoulder pauldrons.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(shoulderX - 24, shoulderY + 10, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(shoulderX + 24, shoulderY + 10, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = d.trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(shoulderX - 24, shoulderY + 10, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(shoulderX + 24, shoulderY + 10, 13, 0, Math.PI * 2); ctx.stroke();

  // ---- Back arm ----
  const backArmY = shoulderY + 16;
  limb(ctx, shoulderX - dir * 6, backArmY, shoulderX - dir * 30, backArmY + 30, 12, dark);

  // ---- Weapon (held in the back hand, read at a glance) ----
  drawWeapon(ctx, f, shoulderX, shoulderY, dir, flash);

  // ---- Front arm, posed by state ----
  const armX = shoulderX + dir * 8;
  const armY = shoulderY + 14;
  const fistR = d.weapon === 'gauntlets' ? 13 : 10;
  if (f.state === 'attack' && f.attack) {
    const mv = f.attack.move.key;
    if (mv === 'punch') {
      const ext = 36 + Math.min(40, f.attack.t * 9);
      limb(ctx, armX, armY, armX + dir * ext, armY - 6, 13, skin);
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(armX + dir * ext, armY - 6, fistR, 0, Math.PI * 2); ctx.fill();
      if (d.weapon === 'gauntlets') drawSparks(ctx, armX + dir * ext, armY - 6, '#ffe14d');
    } else if (mv === 'special') {
      // Both hands forward, charging the projectile.
      limb(ctx, armX, armY, armX + dir * 34, armY - 2, 12, skin);
      limb(ctx, armX, armY + 10, armX + dir * 32, armY + 12, 12, dark);
      const glow = ctx.createRadialGradient(armX + dir * 42, armY, 2, armX + dir * 42, armY, 32);
      glow.addColorStop(0, d.specialColor);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(armX + dir * 42, armY, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(armX + dir * 42, armY, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      limb(ctx, armX, armY, armX + dir * 26, armY + 22, 12, skin);
    }
  } else if (f.state === 'block') {
    // Arms crossed in front, with a shield arc.
    limb(ctx, armX, armY, armX + dir * 30, armY - 8, 12, skin);
    limb(ctx, armX, armY + 10, armX + dir * 28, armY + 14, 12, dark);
    ctx.strokeStyle = d.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(armX + dir * 34, armY + 4, 30, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (f.state === 'win') {
    limb(ctx, armX, armY, armX + dir * 12, armY - 52, 12, skin);
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(armX + dir * 12, armY - 52, fistR, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'hit') {
    limb(ctx, armX, armY, armX + dir * 6, armY - 38, 12, skin);
    limb(ctx, armX, armY + 10, armX - dir * 22, armY - 18, 12, dark);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 9 : Math.sin(frame / 20) * 3;
    limb(ctx, armX, armY, armX + dir * 16, armY + 30 + swing, 12, skin);
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(armX + dir * 16, armY + 30 + swing, fistR - 1, 0, Math.PI * 2); ctx.fill();
  }

  // ---- Head ----
  const hx = shoulderX + lean * 0.4;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(hx, headY, 18, 0, Math.PI * 2); ctx.fill();
  if (d.id === 'ash') {
    // Topknot and headband with flowing tails.
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(hx, headY - 8, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.sash;
    ctx.fillRect(hx - 18, headY - 9, 36, 6);
    ctx.fillStyle = d.sash;
    ctx.beginPath(); ctx.moveTo(hx - dir * 16, headY - 6); ctx.lineTo(hx - dir * 34, headY + 8); ctx.lineTo(hx - dir * 28, headY + 12); ctx.closePath(); ctx.fill();
  } else if (d.id === 'glacier') {
    // Horned helm.
    ctx.fillStyle = d.clothDark;
    ctx.beginPath(); ctx.arc(hx, headY - 2, 19, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx - 15, headY - 8); ctx.quadraticCurveTo(hx - 32, headY - 26, hx - 25, headY - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 15, headY - 8); ctx.quadraticCurveTo(hx + 32, headY - 26, hx + 25, headY - 36); ctx.stroke();
  } else if (d.id === 'volt') {
    // Spiky storm hair and a yellow band.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(hx - 16, headY - 4);
    ctx.lineTo(hx - 12, headY - 26); ctx.lineTo(hx - 4, headY - 12);
    ctx.lineTo(hx + 2, headY - 30); ctx.lineTo(hx + 10, headY - 12);
    ctx.lineTo(hx + 17, headY - 22); ctx.lineTo(hx + 17, headY - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(hx - 18, headY - 8, 36, 5);
  } else {
    // Terra: stone circlet with studs.
    ctx.fillStyle = d.trim;
    ctx.fillRect(hx - 18, headY - 10, 36, 6);
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(hx - 10, headY - 10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx, headY - 12, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 10, headY - 10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(hx, headY - 6, 10, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Eye and brow, looking toward the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(hx + dir * 7, headY - 1, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(hx + dir * 2, headY - 8); ctx.lineTo(hx + dir * 12, headY - 6); ctx.stroke();
  ctx.restore();
}

// A fighter's weapon, drawn in the back hand so the silhouette reads.
function drawWeapon(ctx, f, shoulderX, shoulderY, dir, flash) {
  const d = f.def;
  const bx = shoulderX - dir * 8;
  const by = shoulderY + 18;
  const raise = f.state === 'win' || (f.state === 'attack' && f.attack && f.attack.move.key === 'special');
  if (d.weapon === 'staff') {
    const topX = bx - dir * 26, topY = by - (raise ? 108 : 92);
    limb(ctx, bx + dir * 10, by + 52, topX, topY, 7, flash ? '#fff' : '#6b4a26');
    const fg = ctx.createRadialGradient(topX, topY, 2, topX, topY, 22);
    fg.addColorStop(0, '#ffe27a');
    fg.addColorStop(0.5, d.specialColor);
    fg.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(topX, topY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(topX, topY, 8, 0, Math.PI * 2); ctx.fill();
  } else if (d.weapon === 'spear') {
    const tipX = bx + dir * 44, tipY = by - (raise ? 96 : 78);
    limb(ctx, bx - dir * 26, by + 46, tipX, tipY, 6, flash ? '#fff' : '#9fd8ff');
    ctx.fillStyle = flash ? '#fff' : d.specialColor;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - dir * 14, tipY + 12);
    ctx.lineTo(tipX - dir * 4, tipY + 20);
    ctx.closePath(); ctx.fill();
  } else if (d.weapon === 'gauntlets') {
    // Lightning crackles around the back fist.
    drawSparks(ctx, bx - dir * 26, by + 28, '#ffe14d');
  } else if (d.weapon === 'hammer') {
    const hx = bx - dir * 20, hy = by - (raise ? 84 : 66);
    limb(ctx, bx + dir * 8, by + 48, hx, hy, 7, flash ? '#fff' : '#6b4a26');
    ctx.fillStyle = flash ? '#fff' : '#8a7a5e';
    roundRect(ctx, hx - 20, hy - 14, 40, 28, 6); ctx.fill();
    ctx.strokeStyle = d.trim; ctx.lineWidth = 2;
    roundRect(ctx, hx - 20, hy - 14, 40, 28, 6); ctx.stroke();
  }
}

// Small jagged lightning bolts around a point (Volt's gauntlets).
function drawSparks(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    let px = x, py = y;
    ctx.moveTo(px, py);
    for (let s = 0; s < 3; s++) {
      px += Math.cos(a + (s - 1) * 0.5) * 9;
      py += Math.sin(a + (s - 1) * 0.5) * 9;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

// ---- HUD ----

export function drawHud(ctx, game) {
  const { p1, p2 } = game;
  hpBar(ctx, 60, 26, 470, 30, p1.hp, p1.maxHp, p1.def, false);
  hpBar(ctx, 750, 26, 470, 30, p2.hp, p2.maxHp, p2.def, true);
  // Names.
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.name, 60, 82);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1220, 82);
  // Round pips flank the timer circle (kept clear of the READY labels).
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(576 - i * 28, 48, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(704 + i * 28, 48, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Circular countdown timer.
  const cx = 640, cy = 48, r = 36;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.stroke();
  const frac = Math.max(0, game.timer) / 99;
  ctx.strokeStyle = frac < 0.2 ? '#ff4040' : '#ffd23f';
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, game.timer)), cx, cy + 13);
  // Meter bars (special) with a READY glow at full meter.
  meterBar(ctx, 60, 112, 260, 12, p1.meter / 100, p1.def, false, game.frame);
  meterBar(ctx, 960, 112, 260, 12, p2.meter / 100, p2.def, true, game.frame);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.def.specialColor;
  ctx.fillText(p1.def.specialName.toUpperCase(), 60, 144);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.def.specialColor;
  ctx.fillText(p2.def.specialName.toUpperCase(), 1220, 144);
  // Guard bars: block stamina under the meter.
  guardBar(ctx, 60, 152, 260, 8, p1.guard / 100, false);
  guardBar(ctx, 960, 152, 260, 8, p2.guard / 100, true);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('GUARD', 60, 172);
  ctx.textAlign = 'right';
  ctx.fillText('GUARD', 1220, 172);
  // Combo popups and big event popups.
  drawPopups(ctx, game);
}

function hpBar(ctx, x, y, w, h, hp, maxHp, def, flip) {
  const frac = Math.max(0, hp) / maxHp;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 9); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffe27a');
  grad.addColorStop(0.5, def.cloth);
  grad.addColorStop(1, '#a11');
  ctx.fillStyle = grad;
  if (flip) roundRect(ctx, x + w - fw, y, fw, h, 6); else roundRect(ctx, x, y, fw, h, 6);
  ctx.fill();
  if (frac < 0.25) {
    ctx.fillStyle = `rgba(255,40,40,${0.25 + 0.2 * Math.sin(Date.now() / 150)})`;
    if (flip) roundRect(ctx, x + w - fw, y, fw, h, 6); else roundRect(ctx, x, y, fw, h, 6);
    ctx.fill();
  }
  // Numeric HP.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(String(Math.max(0, Math.ceil(hp))), flip ? x + w - 10 : x + 10, y + h - 6);
}

function meterBar(ctx, x, y, w, h, frac, def, flip, frame) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
  ctx.fillStyle = '#12202e';
  roundRect(ctx, x, y, w, h, 4); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = def.specialColor;
  if (flip) roundRect(ctx, x + w - fw, y, fw, h, 4); else roundRect(ctx, x, y, fw, h, 4);
  ctx.fill();
  if (frac >= 0.5) {
    const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
    ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
    ctx.lineWidth = 2;
    if (flip) roundRect(ctx, x + w - fw, y, fw, h, 4); else roundRect(ctx, x, y, fw, h, 4);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * pulse})`;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y - 6);
  }
}

function guardBar(ctx, x, y, w, h, frac, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 4); ctx.fill();
  ctx.fillStyle = '#1a2a3a';
  roundRect(ctx, x, y, w, h, 3); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac < 0.3 ? '#ff6a3c' : '#9fd8ff';
  if (flip) roundRect(ctx, x + w - fw, y, fw, h, 3); else roundRect(ctx, x, y, fw, h, 3);
  ctx.fill();
}

// Combo counts and big event text (COUNTER!, GUARD CRUSH, CLASH!).
function drawPopups(ctx, game) {
  ctx.textAlign = 'center';
  for (const s of [game.stats.p1, game.stats.p2]) {
    if (s.combo >= 2 && s.comboT > 0) {
      const a = Math.min(1, s.comboT / 30);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 34px Arial Black, Arial, sans-serif';
      const side = s === game.stats.p1 ? 320 : 960;
      ctx.fillText(`${s.combo} HITS`, side, 220);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText(`${s.comboDmg} DMG`, side, 250);
      ctx.globalAlpha = 1;
    }
  }
  for (const p of game.popups) {
    const a = Math.max(0, 1 - p.t / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.font = `bold ${p.size}px Arial Black, Arial, sans-serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 14;
    ctx.fillText(p.text, p.x, p.y - p.t * 0.4);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

// ---- Effects ----

export function drawProjectiles(ctx, game) {
  for (const p of game.projectiles) {
    if (p.kind === 'lance') {
      // Ice shard: a long diamond flying point-first.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.vx > 0 ? 0 : Math.PI);
      const g = ctx.createLinearGradient(-34, 0, 34, 0);
      g.addColorStop(0, 'rgba(111,210,255,0)');
      g.addColorStop(0.6, p.color);
      g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(36, 0); ctx.lineTo(0, -11); ctx.lineTo(-34, 0); ctx.lineTo(0, 11);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'bolt') {
      // Lightning: a jagged bolt with a glow.
      ctx.save();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      const dir = Math.sign(p.vx);
      let px = p.x - dir * 40, py = p.y + 8;
      ctx.moveTo(px, py);
      for (let i = 0; i < 4; i++) {
        px += dir * 20;
        py += (i % 2 === 0 ? -14 : 14);
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'boulder') {
      // Rolling rock with cracks.
      ctx.fillStyle = '#8a6a42';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a8875e';
      ctx.beginPath(); ctx.arc(p.x - 6, p.y - 7, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5e4426'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - 10, p.y - 4); ctx.lineTo(p.x + 2, p.y + 4); ctx.lineTo(p.x + 10, p.y - 6); ctx.stroke();
    } else {
      // Fireball with a white core and a trail.
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 48);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.3, p.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(p.x - p.vx * 2, p.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x - p.vx * 3.5, p.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const a = Math.max(0, pt.life / pt.max);
    if (pt.kind === 'dmg') {
      // Floating damage number.
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.font = 'bold 26px Arial Black, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pt.text, pt.x, pt.y);
      ctx.globalAlpha = 1;
    } else if (pt.kind === 'ring') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 - a) + 8, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (pt.kind === 'spark') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const len = 14 + (1 - a) * 18;
      ctx.beginPath();
      ctx.moveTo(pt.x - pt.vx * 0.4, pt.y - pt.vy * 0.4);
      ctx.lineTo(pt.x - pt.vx * 0.4 + pt.dx * len, pt.y - pt.vy * 0.4 + pt.dy * len);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * a + 1, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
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

export function spawnDamageNumber(game, x, y, text, color) {
  game.particles.push({
    kind: 'dmg', x, y, vx: 0, vy: -1.4, dx: 0, dy: 0,
    color: color || '#fff', life: 55, max: 55, r: 0, text,
  });
}

export function spawnRing(game, x, y, color) {
  game.particles.push({
    kind: 'ring', x, y, vx: 0, vy: 0, dx: 0, dy: 0,
    color, life: 26, max: 26, r: 70,
  });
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
