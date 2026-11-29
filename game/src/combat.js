// combat.js — hit resolution, projectiles and round flow helpers.

import { MOVES } from './fighter.js';

// A strike lands when the defender's body is inside the attack's reach
// in front of the attacker, while the attack is in its active frames.
export function tryStrike(attacker, defender, game) {
  const a = attacker.attack;
  if (!a || a.hitDone) return;
  const { move } = a;
  if (move.projectile) return; // specials are projectiles, handled below
  const activeStart = move.startup;
  const activeEnd = move.startup + move.active;
  if (a.t < activeStart || a.t >= activeEnd) return;
  const reach = attacker.x + attacker.facing * (attacker.halfW + move.range);
  const front = defender.x + (attacker.facing === 1 ? -defender.halfW : defender.halfW);
  const behind = defender.x + (attacker.facing === 1 ? defender.halfW : -defender.halfW);
  const inFront = attacker.facing === 1 ? front <= reach && behind >= attacker.x : front >= reach && behind <= attacker.x;
  const vertical = Math.abs(attacker.y - defender.y) < 150;
  if (!inFront || !vertical || defender.ko) return;
  a.hitDone = true;
  const dealt = defender.takeHit(move.dmg, move.push, attacker.x);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  game.onHit(attacker, defender, move, dealt);
}

export function spawnProjectile(owner, game) {
  const dir = owner.facing;
  game.projectiles.push({
    owner, x: owner.x + dir * 46, y: owner.y - 118,
    vx: dir * 11, r: 16, dmg: MOVES.special.dmg, dead: false,
    color: owner.def.specialColor, life: 0,
  });
}

export function updateProjectiles(game) {
  for (const p of game.projectiles) {
    p.x += p.vx;
    p.life++;
    const foe = p.owner === game.p1 ? game.p2 : game.p1;
    const hit = !foe.ko && Math.abs(p.x - foe.x) < foe.halfW + p.r && Math.abs(p.y - (foe.y - foe.height / 2)) < foe.height / 2 + p.r;
    if (hit) {
      const dealt = foe.takeHit(p.dmg, 7, p.x);
      p.owner.meter = Math.min(100, p.owner.meter + 10);
      game.onHit(p.owner, foe, MOVES.special, dealt, p.x, p.y - 40);
      p.dead = true;
      continue;
    }
    if (p.x < 20 || p.x > 1260 || p.life > 200) p.dead = true;
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);
}

// Timer: one second per 60 frames. Returns 'timeout' when it hits zero.
export function tickTimer(game) {
  if (game.phase !== 'fight') return;
  game.timerFrame++;
  if (game.timerFrame >= 60) {
    game.timerFrame = 0;
    game.timer--;
    if (game.timer <= 0) {
      game.timer = 0;
      const winner = game.p1.hp === game.p2.hp ? null
        : game.p1.hp > game.p2.hp ? game.p1 : game.p2;
      game.endRound(winner, 'TIME UP');
    }
  }
}
