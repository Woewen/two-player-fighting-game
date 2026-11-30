// stage.js — the torch-lit mountain arena: sky, moon, peaks, torches,
// drifting embers and the stone floor. All drawn in code, seeded so a
// screenshot with the same seed looks the same every time.

// mulberry32: small deterministic RNG.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Stage {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.embers = [];
    for (let i = 0; i < 46; i++) {
      this.embers.push({
        x: this.rng() * 1280, y: this.rng() * 700, s: 1 + this.rng() * 2.4,
        drift: 0.2 + this.rng() * 0.7, sway: this.rng() * Math.PI * 2,
        hue: this.rng() < 0.6 ? 28 : 190,
      });
    }
    this.torchX = [150, 420, 860, 1130];
    // Pale snow motes drifting down on the frost side of the ridge.
    this.snow = [];
    for (let i = 0; i < 34; i++) {
      this.snow.push({
        x: 640 + this.rng() * 640, y: this.rng() * 640, s: 1 + this.rng() * 2,
        fall: 0.4 + this.rng() * 0.9, sway: this.rng() * Math.PI * 2,
      });
    }
    // Foreground rocks and grass tufts, silhouetted at the frame's edge.
    this.rocks = [];
    for (let i = 0; i < 8; i++) {
      this.rocks.push({ x: this.rng() * 1280, w: 60 + this.rng() * 90, h: 14 + this.rng() * 26 });
    }
  }

  update(frame) {
    for (const e of this.embers) {
      e.y -= e.drift;
      e.x += Math.sin(frame / 40 + e.sway) * 0.4;
      if (e.y < -10) { e.y = 710; e.x = this.rng() * 1280; }
    }
    for (const s of this.snow) {
      s.y += s.fall;
      s.x += Math.sin(frame / 55 + s.sway) * 0.5;
      if (s.y > 660) { s.y = -10; s.x = 640 + this.rng() * 640; }
    }
  }

  draw(ctx, frame) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, 700);
    sky.addColorStop(0, '#1b1035');
    sky.addColorStop(0.45, '#4a2350');
    sky.addColorStop(0.75, '#8a3b4d');
    sky.addColorStop(1, '#c96f3f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 700);

    // Moon and glow.
    ctx.fillStyle = '#f4e8c8';
    ctx.beginPath(); ctx.arc(1050, 130, 52, 0, Math.PI * 2); ctx.fill();
    const glow = ctx.createRadialGradient(1050, 130, 20, 1050, 130, 150);
    glow.addColorStop(0, 'rgba(244,232,200,0.35)');
    glow.addColorStop(1, 'rgba(244,232,200,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(1050, 130, 150, 0, Math.PI * 2); ctx.fill();

    // Mountain silhouettes, two layers.
    ctx.fillStyle = '#2c1c46';
    this.peaks(ctx, [[0, 520], [180, 330], [360, 500], [560, 300], [760, 510], [960, 350], [1140, 500], [1280, 420]], 700);
    ctx.fillStyle = '#3d2658';
    this.peaks(ctx, [[0, 580], [220, 430], [420, 580], [640, 420], [880, 580], [1100, 450], [1280, 570]], 700);

    // Distant shrine gate on the ridge.
    ctx.fillStyle = '#1b1035';
    ctx.fillRect(600, 470, 80, 12);
    ctx.fillRect(612, 482, 10, 70);
    ctx.fillRect(658, 482, 10, 70);
    ctx.fillRect(596, 552, 88, 10);

    // A string of paper lanterns between two posts, mid-ground.
    ctx.strokeStyle = 'rgba(20,12,30,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(180, 470); ctx.quadraticCurveTo(640, 520, 1100, 470); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const lx = 180 + t * 920;
      const ly = 470 + Math.sin(t * Math.PI) * 22;
      const glow = ctx.createRadialGradient(lx, ly + 14, 2, lx, ly + 14, 26);
      glow.addColorStop(0, 'rgba(255,190,90,0.4)');
      glow.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly + 14, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#ff5a3c' : '#ffd23f';
      ctx.beginPath(); ctx.ellipse(lx, ly + 14, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8f2f0e';
      ctx.fillRect(lx - 5, ly, 10, 3);
      ctx.fillRect(lx - 5, ly + 25, 10, 3);
    }

    // Stone floor.
    const floor = ctx.createLinearGradient(0, 648, 0, 800);
    floor.addColorStop(0, '#5a4636');
    floor.addColorStop(0.25, '#4a382c');
    floor.addColorStop(1, '#241a14');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 648, 1280, 152);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 160 - 40, 648);
      ctx.lineTo(i * 160 + 30, 800);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,190,90,0.25)';
    ctx.beginPath(); ctx.moveTo(0, 648); ctx.lineTo(1280, 648); ctx.stroke();

    // Torches with flickering flames.
    for (const x of this.torchX) {
      const fl = Math.sin(frame / 7 + x) * 2 + Math.sin(frame / 3.1 + x * 2) * 1.2;
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(x - 4, 560, 8, 88);
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(x - 9, 552, 18, 10);
      const fg = ctx.createRadialGradient(x, 540, 2, x, 540, 42);
      fg.addColorStop(0, 'rgba(255,214,110,0.5)');
      fg.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(x, 540, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.moveTo(x, 522 + fl * 0.4);
      ctx.quadraticCurveTo(x + 11, 538, x + 3, 552);
      ctx.quadraticCurveTo(x - 4, 552, x - 8, 538);
      ctx.quadraticCurveTo(x - 6, 530, x, 522 + fl * 0.4);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.arc(x, 542, 4.5 + fl * 0.3, 0, Math.PI * 2); ctx.fill();
    }

    // Drifting embers.
    for (const e of this.embers) {
      ctx.fillStyle = e.hue < 100 ? 'rgba(255,150,60,0.85)' : 'rgba(150,210,255,0.7)';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2); ctx.fill();
    }
    // Snow motes on the frost side.
    for (const s of this.snow) {
      ctx.fillStyle = 'rgba(220,240,255,0.8)';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, Math.PI * 2); ctx.fill();
    }
    // Foreground rocks and grass, dark against the floor.
    ctx.fillStyle = 'rgba(12,8,6,0.55)';
    for (const r of this.rocks) {
      ctx.beginPath();
      ctx.ellipse(r.x, 800, r.w, r.h, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,30,16,0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const gx = (i * 137 + 60) % 1280;
      ctx.beginPath();
      ctx.moveTo(gx, 800);
      ctx.quadraticCurveTo(gx + 6, 770, gx + 12, 748);
      ctx.moveTo(gx + 8, 800);
      ctx.quadraticCurveTo(gx + 14, 772, gx + 22, 752);
      ctx.stroke();
    }
  }

  peaks(ctx, pts, base) {
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(1280, base);
    ctx.closePath();
    ctx.fill();
  }
}
