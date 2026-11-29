// ai.js — a simple CPU opponent: closes distance, strikes in range,
// blocks sometimes, jumps now and then. Deterministic-ish, beatable.

export class CpuBrain {
  constructor(rng) {
    this.rng = rng;
    this.cooldown = 0;
    this.plan = 'approach';
    this.planT = 0;
  }

  // Returns an intent shaped like Input.intent().
  decide(self, foe) {
    const intent = { left: false, right: false, jump: false, down: false, block: false, punch: false, kick: false, special: false };
    if (self.ko || self.state === 'hit' || self.state === 'attack') return intent;
    this.cooldown--;
    this.planT--;
    const dist = Math.abs(foe.x - self.x);
    const toward = foe.x > self.x ? 'right' : 'left';
    const away = foe.x > self.x ? 'left' : 'right';

    // Re-plan every so often.
    if (this.planT <= 0) {
      const roll = this.rng();
      if (foe.attack && foe.attack.t < foe.attack.move.startup + 2 && dist < 200) {
        this.plan = roll < 0.45 ? 'block' : 'retreat';
      } else if (dist > 240) this.plan = 'approach';
      else if (dist > 130) this.plan = roll < 0.7 ? 'approach' : 'poke';
      else this.plan = roll < 0.55 ? 'attack' : roll < 0.75 ? 'poke' : 'retreat';
      this.planT = 18 + Math.floor(this.rng() * 30);
    }

    if (this.plan === 'approach') intent[toward] = true;
    if (this.plan === 'retreat') intent[away] = true;
    if (this.plan === 'block') intent.block = true;
    if (this.plan === 'poke' && dist < 150 && this.cooldown <= 0) {
      intent.kick = true;
      this.cooldown = 26;
    }
    if (this.plan === 'attack' && this.cooldown <= 0) {
      if (dist < 95) intent.punch = true;
      else if (dist < 150) intent.kick = true;
      else if (self.meter >= 50 && this.rng() < 0.5) intent.special = true;
      else intent[toward] = true;
      this.cooldown = 22 + Math.floor(this.rng() * 18);
    }
    // Occasional jump-in when far away.
    if (dist > 320 && this.rng() < 0.012 && self.onGround) {
      intent.jump = true;
      intent[toward] = true;
    }
    return intent;
  }
}
