// fighter.js — one combatant: body, state machine and moves.
// Ember Clash is an original game; Ash and Glacier are original characters.

export const MOVES = {
  punch:   { key: 'punch',   range: 82,  dmg: 6,  startup: 4,  active: 4,  recover: 9,  meter: 8,  hitstop: 4, push: 3, lunge: 3 },
  kick:    { key: 'kick',    range: 118, dmg: 9,  startup: 8,  active: 5,  recover: 15, meter: 12, hitstop: 6, push: 6, lunge: 5 },
  special: { key: 'special', range: 0,   dmg: 12, startup: 12, active: 1,  recover: 20, meter: -50, hitstop: 8, push: 7, projectile: true },
};

export const CHARACTERS = {
  ash: {
    id: 'ash', name: 'ASH', title: 'The Ember Monk',
    skin: '#e8b48a', cloth: '#d94f1e', clothDark: '#8f2f0e', trim: '#ffb347',
    accent: '#ff7a1a', sash: '#ffd23f', hair: '#2b1a12',
    specialColor: '#ff8c1a', specialName: 'Ember Wave',
  },
  glacier: {
    id: 'glacier', name: 'GLACIER', title: 'The Frost Warden',
    skin: '#cfe3ea', cloth: '#2e6fb0', clothDark: '#16385e', trim: '#9fd8ff',
    accent: '#4fc3ff', sash: '#dfefff', hair: '#e8f4ff',
    specialColor: '#6fd2ff', specialName: 'Frost Lance',
  },
};

export const GROUND_Y = 648;
export const WALK_SPEED = 3.4;
export const JUMP_V = -14.5;
export const GRAVITY = 0.75;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = 100;
    this.meter = 25;
    this.rounds = 0;
    this.state = 'idle'; // idle|walk|jump|crouch|attack|block|hit|ko|win|intro
    this.stateT = 0;
    this.attack = null; // { move, t, hitDone }
    this.blocking = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.hitFlash = 0;
    this.ko = false;
  }

  get halfW() { return this.state === 'crouch' ? 30 : 26; }
  get height() { return this.state === 'crouch' ? 108 : 172; }

  reset(x, facing) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.hp = 100; this.meter = 25;
    this.state = 'intro'; this.stateT = 0; this.attack = null;
    this.blocking = false; this.onGround = true; this.ko = false; this.hitFlash = 0;
  }

  busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  startAttack(key) {
    const move = MOVES[key];
    if (!move || this.busy() || !this.onGround) return false;
    if (key === 'special' && this.meter < 50) return false;
    if (key === 'special') this.meter -= 50;
    this.attack = { move, t: 0, hitDone: false, fired: false };
    this.state = 'attack';
    this.stateT = 0;
    this.vx = this.facing * (move.lunge || 0);
    return true;
  }

  takeHit(dmg, push, fromX) {
    if (this.ko) return 0;
    const blocked = this.blocking && this.onGround && Math.sign(fromX - this.x) === this.facing;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1);
      this.meter = Math.min(100, this.meter + 6);
      this.vx = (this.x < fromX ? -1 : 1) * push * 0.4;
      this.hitFlash = 3;
      return 1; // chip damage, blocked
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = Math.min(100, this.meter + dmg * 0.8);
    this.state = 'hit';
    this.stateT = 0;
    this.attack = null;
    this.vx = (this.x < fromX ? -1 : 1) * push;
    this.hitFlash = 6;
    if (this.hp <= 0) {
      this.ko = true;
      this.state = 'ko';
      this.stateT = 0;
      this.vy = -6;
      this.onGround = false;
    }
    return dmg;
  }

  update(intent, opponent, game) {
    this.stateT++;
    if (this.hitFlash > 0) this.hitFlash--;
    if (this.state === 'ko' || this.state === 'win') {
      this.applyPhysics();
      return;
    }
    if (this.state === 'hit') {
      this.applyPhysics();
      if (this.stateT > 12) { this.state = 'idle'; this.stateT = 0; }
      return;
    }
    if (this.state === 'attack' && this.attack) {
      const a = this.attack;
      a.t++;
      const total = a.move.startup + a.move.active + a.move.recover;
      if (a.t >= total) { this.attack = null; this.state = 'idle'; this.stateT = 0; }
      this.applyPhysics();
      return;
    }
    // free control
    this.facing = opponent.x >= this.x ? 1 : -1;
    this.blocking = false;
    const left = intent.left, right = intent.right;
    if (intent.block && this.onGround) {
      this.state = 'block';
      this.blocking = true;
      this.vx = 0;
    } else if (intent.down && this.onGround) {
      this.state = 'crouch';
      this.vx = 0;
    } else {
      if (intent.jump && this.onGround) {
        this.vy = JUMP_V;
        this.onGround = false;
        this.state = 'jump';
      } else if (!this.onGround) {
        this.state = 'jump';
      } else if (left || right) {
        this.state = 'walk';
        this.walkPhase += 0.35;
        this.vx = (left ? -WALK_SPEED : 0) + (right ? WALK_SPEED : 0);
      } else {
        this.state = 'idle';
        this.vx = 0;
      }
      if (this.onGround) {
        if (intent.punch) this.startAttack('punch');
        else if (intent.kick) this.startAttack('kick');
        else if (intent.special) {
          if (this.startAttack('special')) game.onSpecial(this);
        }
      }
    }
    this.applyPhysics();
    // keep fighters from walking through each other
    const minGap = this.halfW + opponent.halfW + 6;
    const gap = Math.abs(this.x - opponent.x);
    if (gap < minGap && this.y > GROUND_Y - 120 && opponent.y > GROUND_Y - 120) {
      const push = (minGap - gap) / 2;
      this.x += this.x < opponent.x ? -push : push;
    }
  }

  applyPhysics() {
    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) {
      this.vy += GRAVITY;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y; this.vy = 0; this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
    }
    if (this.onGround) this.vx *= 0.6;
    this.x = Math.max(70, Math.min(1210, this.x));
  }
}
