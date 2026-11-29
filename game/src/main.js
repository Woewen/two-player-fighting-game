// main.js — Ember Clash: game state, loop, round flow, shot modes for
// screenshots, and a small debug hook for play-testing.

import { Fighter, CHARACTERS, MOVES, GROUND_Y } from './fighter.js';
import { tryStrike, spawnProjectile, updateProjectiles, tickTimer } from './combat.js';
import { Input } from './input.js';
import { CpuBrain } from './ai.js';
import { Stage, makeRng } from './stage.js';
import { Sound } from './audio.js';
import { drawFighter, drawHud, drawProjectiles, drawParticles, spawnSparks, spawnDust, drawBanner } from './render.js';
import { drawTitle, drawVersus, drawMatchEnd } from './ui.js';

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
    this.projectiles = [];
    this.particles = [];
    this.phase = 'title'; // title|versus|fight|roundEnd|matchEnd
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
    this.shot = params.get('shot') || null;
    window.addEventListener('keydown', () => this.sound.unlock(), { once: true });
    canvas.addEventListener('mousedown', () => this.sound.unlock(), { once: true });
  }

  startMatch(vsCpu) {
    this.vsCpu = vsCpu;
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

  onHit(attacker, defender, move, dealt, x, y) {
    const ix = x ?? (attacker.x + defender.x) / 2;
    const iy = y ?? (defender.y - defender.height * 0.6);
    this.hitstop = Math.max(this.hitstop, move.hitstop);
    if (dealt > 1) {
      spawnSparks(this, ix, iy, move.key === 'special' ? defender.def.specialColor : '#ffd23f', move.key === 'kick' ? 14 : 9);
      spawnDust(this, defender.x, GROUND_Y, 4);
      this.shake = Math.max(this.shake, move.key === 'kick' ? 6 : 4);
      if (move.key === 'punch') this.sound.punch();
      else if (move.key === 'kick') this.sound.kick();
      else this.sound.hit();
    } else {
      spawnSparks(this, ix, iy, '#9fd8ff', 5);
      this.sound.block();
    }
    if (defender.hp <= 0 && !defender.ko) this.endRound(attacker, 'K.O.');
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
    }
    if (this.freeze) return;

    if (this.phase === 'title') {
      const btns = this._titleBtns;
      if (this.input.pressed.has('Digit1')) this.startMatch(true);
      else if (this.input.pressed.has('Digit2')) this.startMatch(false);
      else if (btns) {
        if (this.input.clickedIn(btns.b1)) this.startMatch(true);
        else if (this.input.clickedIn(btns.b2)) this.startMatch(false);
      }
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

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.stage.draw(ctx, this.frame);
    if (this.phase === 'title') {
      this._titleBtns = drawTitle(ctx, this, this.input.mouse);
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
    }
    ctx.restore();
  }

  // Deterministic scene setups for screenshots (real renders of the game).
  setupShot(name) {
    if (name === 'select') { this.phase = 'title'; this.freeze = true; return; }
    this.startMatch(true);
    this.phase = 'fight';
    this.phaseT = 0;
    this.introT = 0;
    this.banner = null;
    if (name === 'cover') {
      this.p1.x = 470; this.p2.x = 800;
      this.p1.hp = 72; this.p2.hp = 68;
      this.p1.meter = 20; this.p2.meter = 62;
      this.timer = 87;
      this.p1.state = 'attack';
      this.p1.attack = { move: MOVES.special, t: 30, hitDone: false, fired: true };
      this.p2.state = 'attack';
      this.p2.attack = { move: MOVES.punch, t: 3, hitDone: false, fired: false };
      // The special is already in flight, frozen mid-air for the shot.
      this.projectiles.push({
        owner: this.p1, x: 640, y: 530, vx: 11, r: 16, dmg: MOVES.special.dmg,
        dead: false, color: this.p1.def.specialColor, life: 5,
      });
      this.freeze = true;
    } else if (name === 'special') {
      this.p1.x = 430; this.p2.x = 720;
      this.p1.hp = 80; this.p2.hp = 41;
      this.p1.meter = 10; this.p2.meter = 30;
      this.timer = 54;
      this.p1.state = 'attack';
      this.p1.attack = { move: MOVES.special, t: 26, hitDone: false, fired: true };
      this.p2.state = 'hit';
      this.p2.stateT = 3;
      this.p2.hitFlash = 6;
      spawnSparks(this, 700, 520, this.p2.def.specialColor, 30);
      spawnSparks(this, 700, 520, '#ffd23f', 16);
      this.freeze = true;
    } else if (name === 'ko') {
      this.p1.x = 520; this.p2.x = 780;
      this.p1.hp = 34; this.p2.hp = 0;
      this.p1.meter = 70; this.p2.meter = 15;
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
      phase: this.phase, round: this.round, timer: this.timer,
      p1: { hp: this.p1.hp, state: this.p1.state, x: Math.round(this.p1.x), rounds: this.p1.rounds, meter: Math.round(this.p1.meter) },
      p2: { hp: this.p2.hp, state: this.p2.state, x: Math.round(this.p2.x), rounds: this.p2.rounds, meter: Math.round(this.p2.meter) },
      projectiles: this.projectiles.length, particles: this.particles.length,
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
