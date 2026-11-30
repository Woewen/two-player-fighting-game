// main.js — Ember Clash: game state, loop, round flow, character select,
// pause, combos and popups, shot modes for screenshots, and a small
// debug hook for play-testing.

import { Fighter, CHARACTERS, ROSTER, MOVES, GROUND_Y } from './fighter.js';
import { tryStrike, spawnProjectile, updateProjectiles, tickTimer } from './combat.js';
import { Input } from './input.js';
import { CpuBrain } from './ai.js';
import { Stage, makeRng } from './stage.js';
import { Sound } from './audio.js';
import { drawFighter, drawHud, drawProjectiles, drawParticles, spawnSparks, spawnDust, spawnDamageNumber, spawnRing, drawBanner } from './render.js';
import { drawTitle, drawSelect, drawVersus, drawMatchEnd, drawPaused, selectCardRect } from './ui.js';

const W = 1280, H = 800;

export class Game {
  constructor(canvas, params) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.params = params;
    this.seed = parseInt(params.get('seed') || '1', 10) || 1;
    this.rng = makeRng(this.seed);
    this.stage = new Stage(this.seed);
    this.input = new Input(canvas);
    this.sound = new Sound();
    this.cpu = new CpuBrain(makeRng(this.seed + 7));
    this.p1 = new Fighter(CHARACTERS.ash, 420, 1);
    this.p2 = new Fighter(CHARACTERS.glacier, 860, -1);
    // Display fighters standing in the select-screen cards.
    this.rosterFighters = ROSTER.map((id, i) => {
      const r = selectCardRect(i);
      const f = new Fighter(CHARACTERS[id], r.x + r.w / 2, 1);
      f.y = r.y + 272;
      return f;
    });
    this.projectiles = [];
    this.particles = [];
    this.popups = []; // { text, x, y, color, t, max, size }
    this.phase = 'title'; // title|select|versus|fight|roundEnd|matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = 99;
    this.timerFrame = 0;
    this.vsCpu = true;
    this.matchWinner = null;
    this.hitstop = 0;
    this.shake = 0;
    this.introT = 0;
    this.banner = null; // { text, sub, color, t }
    this.frame = 0;
    this.freeze = false;
    this.paused = false;
    this.stats = this.freshStats();
    // Character-select state.
    this.selP1 = 0;
    this.selP2 = 1;
    this.selLockedP1 = false;
    this.selLockedP2 = false;
    this.selPickP1 = null;
    this.selPickP2 = null;
    this.cpuPickT = 0;
    this.shot = params.get('shot') || null;
    window.addEventListener('keydown', () => this.sound.unlock(), { once: true });
    canvas.addEventListener('mousedown', () => this.sound.unlock(), { once: true });
  }

  freshStats() {
    const one = () => ({ combo: 0, comboT: 0, comboDmg: 0, maxCombo: 0, damage: 0 });
    return { p1: one(), p2: one() };
  }

  startMatch(vsCpu) {
    this.vsCpu = vsCpu;
    this.stats = this.freshStats();
    this.selP1 = 0;
    this.selP2 = 1;
    this.selLockedP1 = false;
    this.selLockedP2 = false;
    this.selPickP1 = null;
    this.selPickP2 = null;
    this.cpuPickT = 0;
    this.phase = 'select';
    this.phaseT = 0;
    this.sound.click();
  }

  lockPick() {
    this.p1 = new Fighter(CHARACTERS[ROSTER[this.selPickP1]], 420, 1);
    this.p2 = new Fighter(CHARACTERS[ROSTER[this.selPickP2]], 860, -1);
    this.p1.rounds = 0;
    this.p2.rounds = 0;
    this.round = 1;
    this.matchWinner = null;
    this.phase = 'versus';
    this.phaseT = 0;
    this.sound.click();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.particles = [];
    this.popups = [];
    this.timer = 99;
    this.timerFrame = 0;
    this.introT = 80;
    this.phase = 'fight';
    this.phaseT = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: null, color: '#ffd23f', t: 0 };
    this.sound.bell();
  }

  endRound(winner, reason) {
    if (this.phase !== 'fight') return;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    if (winner) {
      winner.rounds++;
      winner.state = 'win';
      winner.stateT = 0;
      this.banner = { text: reason === 'TIME UP' ? 'TIME UP' : 'K.O.', sub: `${winner.name} TAKES THE ROUND`, color: '#ff5a3c', t: 0 };
    } else {
      this.banner = { text: 'DRAW', sub: 'No one takes the round', color: '#fff', t: 0 };
    }
    this.sound.ko();
    this.shake = 10;
  }

  onSpecial(f) {
    // Charge sound at startup; the projectile itself fires at the active frame.
    this.sound.special();
  }

  onHit(attacker, defender, move, dealt, x, y, counter) {
    const ix = x ?? (attacker.x + defender.x) / 2;
    const iy = y ?? (defender.y - defender.height * 0.6);
    this.hitstop = Math.max(this.hitstop, move.hitstop);
    // Guard crush: the defender's block just broke.
    if (defender.crushed) {
      defender.crushed = false;
      this.popups.push({ text: 'GUARD CRUSH!', x: 640, y: 300, color: '#ff6a3c', t: 0, max: 55, size: 56 });
      spawnSparks(this, ix, iy, '#ff6a3c', 22);
      this.sound.ko();
    }
    if (counter) {
      this.popups.push({ text: 'COUNTER!', x: 640, y: 240, color: '#ffd23f', t: 0, max: 45, size: 52 });
    }
    if (dealt > 1) {
      spawnSparks(this, ix, iy, move.key === 'special' ? defender.def.specialColor : '#ffd23f', move.key === 'kick' ? 14 : 9);
      spawnDust(this, defender.x, GROUND_Y, 4);
      spawnDamageNumber(this, defender.x, defender.y - defender.height - 12, `-${dealt}`, move.key === 'special' ? defender.def.specialColor : '#ffffff');
      this.shake = Math.max(this.shake, move.key === 'kick' ? 6 : 4);
      if (move.key === 'punch') this.sound.punch();
      else if (move.key === 'kick') this.sound.kick();
      else this.sound.hit();
      // Combo tracking for the attacker.
      const s = attacker === this.p1 ? this.stats.p1 : this.stats.p2;
      if (s.comboT > 0) { s.combo++; s.comboDmg += dealt; }
      else { s.combo = 1; s.comboDmg = dealt; }
      s.comboT = 90;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.damage += dealt;
    } else {
      spawnSparks(this, ix, iy, '#9fd8ff', 5);
      this.sound.block();
    }
    if (defender.hp <= 0 && !defender.ko) this.endRound(attacker, 'K.O.');
  }

  onClash(x, y) {
    this.popups.push({ text: 'CLASH!', x, y: y - 30, color: '#ffffff', t: 0, max: 50, size: 48 });
    spawnRing(this, x, y, '#ffd23f');
    spawnSparks(this, x, y, '#ffd23f', 26);
    spawnSparks(this, x, y, '#9fd8ff', 18);
    this.shake = Math.max(this.shake, 8);
    this.sound.hit();
  }

  update() {
    this.frame++;
    this.phaseT++;
    this.stage.update(this.frame);
    // Particles drift and fade — unless the scene is frozen for a screenshot.
    if (!this.freeze) {
      for (const pt of this.particles) {
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.15; pt.life--;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const p of this.popups) p.t++;
      this.popups = this.popups.filter((p) => p.t < p.max);
      for (const s of [this.stats.p1, this.stats.p2]) {
        if (s.comboT > 0) { s.comboT--; if (s.comboT === 0) { s.combo = 0; s.comboDmg = 0; } }
      }
    }
    if (this.freeze) return;

    // M mutes anywhere; P pauses a fight.
    if (this.input.pressed.has('KeyM')) this.sound.enabled = !this.sound.enabled;
    if (this.phase === 'fight' && this.input.pressed.has('KeyP')) {
      this.paused = !this.paused;
      this.sound.click();
    }
    if (this.paused) { this.input.endFrame(); return; }

    if (this.phase === 'title') {
      const btns = this._titleBtns;
      if (this.input.pressed.has('Digit1')) this.startMatch(true);
      else if (this.input.pressed.has('Digit2')) this.startMatch(false);
      else if (btns) {
        if (this.input.clickedIn(btns.b1)) this.startMatch(true);
        else if (this.input.clickedIn(btns.b2)) this.startMatch(false);
      }
    } else if (this.phase === 'select') {
      this.updateSelect();
    } else if (this.phase === 'versus') {
      if (this.phaseT > 95) this.startRound();
    } else if (this.phase === 'fight') {
      if (this.introT > 0) {
        this.introT--;
        if (this.introT === 50) this.banner = { text: 'FIGHT!', sub: null, color: '#fff', t: 0 };
        if (this.introT === 0) this.banner = null;
      }
      if (this.banner) this.banner.t++;
      if (this.hitstop > 0) { this.hitstop--; this.input.endFrame(); return; }
      const locked = this.introT > 0;
      const i1 = locked ? { left: false, right: false, jump: false, down: false, block: false, punch: false, kick: false, special: false } : this.input.p1();
      const i2 = locked ? i1 : (this.vsCpu ? this.cpu.decide(this.p2, this.p1) : this.input.p2());
      this.p1.update(i1, this.p2, this);
      this.p2.update(i2, this.p1, this);
      // Specials fire at the active frame.
      for (const f of [this.p1, this.p2]) {
        const a = f.attack;
        if (a && a.move.projectile && !a.fired && a.t >= a.move.startup) {
          a.fired = true;
          spawnProjectile(f, this);
        }
      }
      tryStrike(this.p1, this.p2, this);
      tryStrike(this.p2, this.p1, this);
      updateProjectiles(this);
      tickTimer(this);
      if (this.p1.ko || this.p2.ko) {
        const w = this.p1.ko ? this.p2 : this.p1;
        this.endRound(w, 'K.O.');
      }
    } else if (this.phase === 'roundEnd') {
      if (this.banner) this.banner.t++;
      if (this.phaseT > 150) {
        const winner = this.p1.rounds >= 2 ? this.p1 : this.p2.rounds >= 2 ? this.p2 : null;
        if (winner) {
          this.matchWinner = winner;
          this.phase = 'matchEnd';
          this.phaseT = 0;
        } else {
          this.round++;
          this.phase = 'versus';
          this.phaseT = 0;
        }
      }
    } else if (this.phase === 'matchEnd') {
      const btns = this._endBtns;
      if (this.input.pressed.has('KeyR')) this.phase = 'title';
      else if (btns && this.input.clickedIn(btns.b)) this.phase = 'title';
    }
    if (this.shake > 0) this.shake *= 0.88;
    this.input.endFrame();
  }

  updateSelect() {
    const pressed = this.input.pressed;
    if (!this.selLockedP1) {
      if (pressed.has('KeyA')) this.selP1 = (this.selP1 + ROSTER.length - 1) % ROSTER.length;
      if (pressed.has('KeyD')) this.selP1 = (this.selP1 + 1) % ROSTER.length;
      if (pressed.has('KeyF')) {
        this.selLockedP1 = true;
        this.selPickP1 = this.selP1;
        this.sound.click();
        if (this.vsCpu) this.cpuPickT = 55;
      }
    } else if (!this.selLockedP2) {
      if (this.vsCpu) {
        if (this.cpuPickT > 0) {
          this.cpuPickT--;
          if (this.cpuPickT === 0) {
            const choices = ROSTER.map((_, i) => i).filter((i) => i !== this.selPickP1);
            this.selPickP2 = choices[Math.floor(this.rng() * choices.length)];
            this.selP2 = this.selPickP2;
            this.selLockedP2 = true;
            this.sound.click();
          }
        }
      } else {
        if (pressed.has('ArrowLeft')) this.selP2 = (this.selP2 + ROSTER.length - 1) % ROSTER.length;
        if (pressed.has('ArrowRight')) this.selP2 = (this.selP2 + 1) % ROSTER.length;
        if (pressed.has('KeyK')) {
          this.selLockedP2 = true;
          this.selPickP2 = this.selP2;
          this.sound.click();
        }
      }
    }
    // Mouse: click a card to lock it for whoever is picking.
    for (let i = 0; i < ROSTER.length; i++) {
      if (this.input.clickedIn(selectCardRect(i))) {
        if (!this.selLockedP1) {
          this.selP1 = i;
          this.selLockedP1 = true;
          this.selPickP1 = i;
          this.sound.click();
          if (this.vsCpu) this.cpuPickT = 55;
        } else if (!this.selLockedP2 && !this.vsCpu) {
          this.selP2 = i;
          this.selLockedP2 = true;
          this.selPickP2 = i;
          this.sound.click();
        }
        break;
      }
    }
    if (this.selLockedP1 && this.selLockedP2) this.lockPick();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.stage.draw(ctx, this.frame);
    if (this.phase === 'title') {
      this._titleBtns = drawTitle(ctx, this, this.input.mouse);
    } else if (this.phase === 'select') {
      drawSelect(ctx, this, this.frame);
    } else if (this.phase === 'versus') {
      drawFighter(ctx, this.p1, this.frame);
      drawFighter(ctx, this.p2, this.frame);
      drawVersus(ctx, this);
    } else {
      drawFighter(ctx, this.p1, this.frame);
      drawFighter(ctx, this.p2, this.frame);
      drawProjectiles(ctx, this);
      drawParticles(ctx, this);
      drawHud(ctx, this);
      if (this.banner && this.banner.t < 90) {
        drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.color);
      }
      if (this.phase === 'matchEnd') {
        this._endBtns = drawMatchEnd(ctx, this, this.input.mouse);
      }
      if (this.paused) drawPaused(ctx);
    }
    ctx.restore();
  }

  // Deterministic scene setups for screenshots (real renders of the game).
  setupShot(name) {
    if (name === 'title') { this.phase = 'title'; this.freeze = true; return; }
    if (name === 'select') {
      this.phase = 'select';
      this.selP1 = 0;
      this.selP2 = 1;
      this.freeze = true;
      return;
    }
    this.startMatch(true);
    this.phase = 'fight';
    this.phaseT = 0;
    this.introT = 0;
    this.banner = null;
    if (name === 'cover') {
      // Two specials meeting head-on: a clash, frozen mid-burst.
      this.p1.x = 470; this.p2.x = 810;
      this.p1.hp = 72; this.p2.hp = 68;
      this.p1.meter = 100; this.p2.meter = 62;
      this.p1.guard = 80; this.p2.guard = 55;
      this.timer = 87;
      this.p1.state = 'attack';
      this.p1.attack = { move: MOVES.special, t: 30, hitDone: false, fired: true };
      this.p2.state = 'attack';
      this.p2.attack = { move: MOVES.special, t: 30, hitDone: false, fired: true };
      this.projectiles.push({
        owner: this.p1, x: 596, y: 518, vx: 11, r: 16, dmg: 12, dead: false,
        kind: this.p1.def.specialKind, color: this.p1.def.specialColor, life: 5,
      });
      this.projectiles.push({
        owner: this.p2, x: 684, y: 518, vx: -12, r: 15, dmg: 14, dead: false,
        kind: this.p2.def.specialKind, color: this.p2.def.specialColor, life: 5,
      });
      spawnRing(this, 640, 518, '#ffd23f');
      spawnSparks(this, 640, 518, '#ff8c1a', 24);
      spawnSparks(this, 640, 518, '#6fd2ff', 18);
      this.popups.push({ text: 'CLASH!', x: 640, y: 470, color: '#ffffff', t: 0, max: 50, size: 48 });
      this.stats.p1.combo = 3; this.stats.p1.comboDmg = 27; this.stats.p1.comboT = 60;
      this.freeze = true;
    } else if (name === 'ko') {
      this.p1.x = 520; this.p2.x = 780;
      this.p1.hp = 34; this.p2.hp = 0;
      this.p1.meter = 70; this.p2.meter = 15;
      this.p1.guard = 90; this.p2.guard = 10;
      this.timer = 41;
      this.p1.rounds = 1;
      this.p1.state = 'win';
      this.p2.state = 'ko';
      this.p2.ko = true;
      this.phase = 'roundEnd';
      this.phaseT = 0;
      this.banner = { text: 'K.O.', sub: 'ASH TAKES THE ROUND', color: '#ff5a3c', t: 0 };
      this.freeze = true;
    }
  }

  debugState() {
    return {
      phase: this.phase, round: this.round, timer: this.timer, paused: this.paused,
      selP1: this.selP1, selP2: this.selP2, selLockedP1: this.selLockedP1, selLockedP2: this.selLockedP2,
      selPickP1: this.selPickP1, selPickP2: this.selPickP2,
      p1: { def: this.p1.def.id, hp: this.p1.hp, maxHp: this.p1.maxHp, state: this.p1.state, x: Math.round(this.p1.x), rounds: this.p1.rounds, meter: Math.round(this.p1.meter), guard: Math.round(this.p1.guard) },
      p2: { def: this.p2.def.id, hp: this.p2.hp, maxHp: this.p2.maxHp, state: this.p2.state, x: Math.round(this.p2.x), rounds: this.p2.rounds, meter: Math.round(this.p2.meter), guard: Math.round(this.p2.guard) },
      projectiles: this.projectiles.length, particles: this.particles.length, popups: this.popups.length,
      stats: this.stats,
    };
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(location.search);
  const game = new Game(canvas, params);
  window.__ember = game;
  if (game.shot) {
    // Screenshots are exactly the 1280x800 canvas: hide the help bar.
    const help = document.getElementById('help');
    if (help) help.style.display = 'none';
    game.setupShot(game.shot);
  }
  function loop() {
    game.update();
    game.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

boot();
