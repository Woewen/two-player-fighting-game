// ui.js — menus and screens: title (with controls), character select,
// VS intro, match end with a report, and the pause overlay.
// Buttons are rectangles the mouse can click or a key can choose.

import { ROSTER, CHARACTERS } from './fighter.js';
import { drawFighter } from './render.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function button(ctx, rect, label, sub, hover, color) {
  ctx.fillStyle = hover ? (color || '#ff7a1a') : 'rgba(10,10,24,0.85)';
  ctx.strokeStyle = hover ? '#fff' : (color || '#ff7a1a');
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 4);
  if (sub) {
    ctx.font = '16px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 30);
  }
}

export function drawTitle(ctx, game, mouse) {
  ctx.fillStyle = 'rgba(8,6,20,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('A  T W O - P L A Y E R   F I G H T I N G   G A M E', 640, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 104px Arial Black, Arial, sans-serif';
  ctx.shadowColor = '#ff5a00';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER', 640, 208);
  ctx.fillStyle = '#6fd2ff';
  ctx.shadowColor = '#2e6fb0';
  ctx.fillText('CLASH', 640, 312);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Four fighters. One mountain ridge. Best of 3 rounds — first to 2 wins.', 640, 356);

  const b1 = { x: 340, y: 396, w: 260, h: 70 };
  const b2 = { x: 680, y: 396, w: 260, h: 70 };
  const h1 = mouse.x >= b1.x && mouse.x <= b1.x + b1.w && mouse.y >= b1.y && mouse.y <= b1.y + b1.h;
  const h2 = mouse.x >= b2.x && mouse.x <= b2.x + b2.w && mouse.y >= b2.y && mouse.y <= b2.y + b2.h;
  button(ctx, b1, 'VS CPU', 'You vs the mountain', h1, '#ff7a1a');
  button(ctx, b2, '2 PLAYERS', 'Share the keyboard', h2, '#4fc3ff');

  // Controls, taught on the title screen itself.
  ctx.fillStyle = 'rgba(10,10,24,0.8)';
  roundRect(ctx, 190, 500, 900, 220, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, 190, 500, 900, 220, 14); ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 536);
  ctx.font = '17px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  const p1x = 230, p2x = 690;
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('PLAYER 1', p1x, 572);
  ctx.fillStyle = '#4fc3ff';
  ctx.fillText('PLAYER 2', p2x, 572);
  ctx.font = '17px Arial, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('A / D — move    W — jump', p1x, 602);
  ctx.fillText('S — block / crouch    F — punch', p1x, 630);
  ctx.fillText('G — kick    H — special (50 meter)', p1x, 658);
  ctx.fillText('← / → — move    ↑ — jump', p2x, 602);
  ctx.fillText('↓ — block / crouch    K — punch', p2x, 630);
  ctx.fillText('L — kick    ; — special (50 meter)', p2x, 658);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Click a mode, or press 1 for VS CPU / 2 for 2 Players  ·  P pauses a fight  ·  M mutes', 640, 700);
  ctx.textAlign = 'center';
  return { b1, b2 };
}

// ---- Character select: 4 cards, stats, moves, pros and cons ----

const CARD_W = 282, CARD_H = 560, CARD_Y = 150, CARD_GAP = 16;
const CARD_X0 = (1280 - (CARD_W * 4 + CARD_GAP * 3)) / 2;

export function selectCardRect(i) {
  return { x: CARD_X0 + i * (CARD_W + CARD_GAP), y: CARD_Y, w: CARD_W, h: CARD_H };
}

export function drawSelect(ctx, game, frame) {
  ctx.fillStyle = 'rgba(8,6,20,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px Arial Black, Arial, sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 96);
  const picking = game.selLockedP1 ? (game.vsCpu ? 'CPU IS CHOOSING…' : 'PLAYER 2 — CHOOSE YOUR FIGHTER') : 'PLAYER 1 — CHOOSE YOUR FIGHTER';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(picking, 640, 132);

  for (let i = 0; i < ROSTER.length; i++) {
    const def = CHARACTERS[ROSTER[i]];
    const r = selectCardRect(i);
    const isP1 = game.selP1 === i;
    const isP2 = game.selP2 === i;
    const lockedP1 = game.selLockedP1 && game.selPickP1 === i;
    const lockedP2 = game.selLockedP2 && game.selPickP2 === i;
    // Card body.
    ctx.fillStyle = 'rgba(10,10,24,0.92)';
    ctx.strokeStyle = lockedP1 || lockedP2 ? '#ffd23f' : def.accent;
    ctx.lineWidth = isP1 || isP2 ? 5 : 3;
    roundRect(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fill(); ctx.stroke();
    // Element tag.
    ctx.fillStyle = def.accent;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(def.element, r.x + r.w / 2, r.y + 32);
    // Portrait: the fighter, standing in the card.
    const show = game.rosterFighters[i];
    show.state = 'idle';
    drawFighter(ctx, show, frame);
    // Name and title.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px Arial Black, Arial, sans-serif';
    ctx.fillText(def.name, r.x + r.w / 2, r.y + 300);
    ctx.fillStyle = def.trim;
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText(def.title, r.x + r.w / 2, r.y + 330);
    // Stat dots: SPD RNG PWR HP ENG.
    const labels = [['SPD', 'speed'], ['RNG', 'range'], ['PWR', 'power'], ['HP', 'health'], ['ENG', 'energy']];
    ctx.textAlign = 'left';
    labels.forEach(([label, key], ri) => {
      const y = r.y + 358 + ri * 22;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.fillText(label, r.x + 26, y);
      for (let d = 0; d < 5; d++) {
        ctx.fillStyle = d < def.stats[key] ? def.accent : 'rgba(255,255,255,0.2)';
        ctx.beginPath(); ctx.arc(r.x + 88 + d * 24, y - 5, 6, 0, Math.PI * 2); ctx.fill();
      }
    });
    // Moves.
    ctx.textAlign = 'center';
    ctx.fillStyle = def.specialColor;
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText('SPECIAL: ' + def.specialName, r.x + r.w / 2, r.y + 478);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('Punch · Kick · ' + def.specialName, r.x + r.w / 2, r.y + 500);
    // Pros / cons (inside the card: the card ends at r.y + 560).
    ctx.fillStyle = '#b7ff5e';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('+ ' + def.pros, r.x + r.w / 2, r.y + 524);
    ctx.fillStyle = '#ff9a8a';
    ctx.fillText('− ' + def.cons, r.x + r.w / 2, r.y + 544);
    // Cursor tags.
    if (isP1 && !lockedP1) {
      ctx.fillStyle = '#ff7a1a';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('▼ P1', r.x + r.w / 2, r.y - 12);
    }
    if (isP2 && !lockedP2 && (game.selLockedP1 || !game.vsCpu)) {
      ctx.fillStyle = '#4fc3ff';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('▼ P2', r.x + r.w / 2, r.y - 12);
    }
    if (lockedP1) {
      ctx.fillStyle = '#ff7a1a';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('P1 LOCKED', r.x + r.w / 2, r.y - 12);
    }
    if (lockedP2) {
      ctx.fillStyle = '#4fc3ff';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('P2 LOCKED', r.x + r.w / 2, r.y - 12);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('P1: A / D to browse, F to lock in   ·   P2: ← / → to browse, K to lock in   ·   or click a card', 640, 748);
}

export function drawVersus(ctx, game) {
  ctx.fillStyle = 'rgba(8,6,20,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  card(ctx, 220, 250, 300, 300, game.p1.def, 'P1');
  card(ctx, 760, 250, 300, 300, game.p2.def, game.vsCpu ? 'CPU' : 'P2');
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 90px Arial Black, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', 640, 400);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`ROUND ${game.round}  ·  FIRST TO 2 WINS`, 640, 640);
}

function card(ctx, x, y, w, h, def, tag) {
  ctx.fillStyle = 'rgba(10,10,24,0.9)';
  ctx.strokeStyle = def.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = def.accent;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(tag, x + w / 2, y + 36);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px Arial Black, Arial, sans-serif';
  ctx.fillText(def.name, x + w / 2, y + 120);
  ctx.fillStyle = def.trim;
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText(def.title, x + w / 2, y + 158);
  ctx.fillStyle = def.specialColor;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('SPECIAL: ' + def.specialName, x + w / 2, y + 210);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText(def.blurb, x + w / 2, y + 250);
}

export function drawMatchEnd(ctx, game, mouse) {
  ctx.fillStyle = 'rgba(8,6,20,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  const winner = game.matchWinner;
  const loser = winner === game.p1 ? game.p2 : game.p1;
  const wStats = winner === game.p1 ? game.stats.p1 : game.stats.p2;
  const lStats = winner === game.p1 ? game.stats.p2 : game.stats.p1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('WINNER', 640, 180);
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 100px Arial Black, Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText(winner.name, 640, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText(`${winner.rounds} — ${loser.rounds}  ·  ${winner.def.title} takes the mountain`, 640, 356);
  // Match report.
  ctx.fillStyle = 'rgba(10,10,24,0.85)';
  roundRect(ctx, 340, 400, 600, 130, 14); ctx.fill();
  ctx.strokeStyle = winner.def.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 400, 600, 130, 14); ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('MATCH REPORT', 640, 434);
  ctx.font = '19px Arial, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${winner.name}: max combo ${wStats.maxCombo} hits · ${wStats.damage} damage dealt`, 640, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`${loser.name}: max combo ${lStats.maxCombo} hits · ${lStats.damage} damage dealt`, 640, 500);
  const b = { x: 490, y: 570, w: 300, h: 74 };
  const hov = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  button(ctx, b, 'REMATCH', 'Back to the title screen', hov, '#ff7a1a');
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Click REMATCH or press R', 640, 690);
  return { b };
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,6,20,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 72px Arial Black, Arial, sans-serif';
  ctx.fillText('PAUSED', 640, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '24px Arial, sans-serif';
  ctx.fillText('Press P to resume  ·  M mutes the sound', 640, 430);
}
