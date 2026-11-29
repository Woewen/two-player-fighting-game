// ui.js — menus and screens: title, mode select, VS intro, match end.
// Buttons are rectangles the mouse can click or a key can choose.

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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTitle(ctx, game, mouse) {
  ctx.fillStyle = 'rgba(8,6,20,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('A  T W O - P L A Y E R   F I G H T I N G   G A M E', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 110px Arial Black, Arial, sans-serif';
  ctx.shadowColor = '#ff5a00';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER', 640, 270);
  ctx.fillStyle = '#6fd2ff';
  ctx.shadowColor = '#2e6fb0';
  ctx.fillText('CLASH', 640, 380);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Fire monk Ash meets frost warden Glacier on the mountain ridge.', 640, 430);
  ctx.fillText('Best of 3 rounds. Punch, kick, block — and spend your meter on a special.', 640, 460);

  const b1 = { x: 340, y: 520, w: 260, h: 74 };
  const b2 = { x: 680, y: 520, w: 260, h: 74 };
  const h1 = mouse.x >= b1.x && mouse.x <= b1.x + b1.w && mouse.y >= b1.y && mouse.y <= b1.y + b1.h;
  const h2 = mouse.x >= b2.x && mouse.x <= b2.x + b2.w && mouse.y >= b2.y && mouse.y <= b2.y + b2.h;
  button(ctx, b1, 'VS CPU', 'You vs Glacier', h1, '#ff7a1a');
  button(ctx, b2, '2 PLAYERS', 'Share the keyboard', h2, '#4fc3ff');
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Click a mode, or press 1 for VS CPU / 2 for 2 Players', 640, 650);
  return { b1, b2 };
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
  ctx.fillText(def.id === 'ash' ? 'Fast punches, burning wave' : 'Heavy kicks, freezing lance', x + w / 2, y + 250);
}

export function drawMatchEnd(ctx, game, mouse) {
  ctx.fillStyle = 'rgba(8,6,20,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  const winner = game.matchWinner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('WINNER', 640, 220);
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 100px Arial Black, Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText(winner.name, 640, 340);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText(`${winner.rounds} — ${winner === game.p1 ? game.p2.rounds : game.p1.rounds}  ·  ${winner.def.title} takes the mountain`, 640, 400);
  const b = { x: 490, y: 470, w: 300, h: 74 };
  const hov = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  button(ctx, b, 'REMATCH', 'Back to the title screen', hov, '#ff7a1a');
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Click REMATCH or press R', 640, 590);
  return { b };
}
