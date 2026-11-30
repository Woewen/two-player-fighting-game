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
  const vertical = Math.abs(attacker.y - defender.y) < 160;
  if (!inFront || !vertical || defender.ko) return;
  a.hitDone = true;
  // A hit that interrupts the defender's own attack is a counter: +3 damage.
  const counter = defender.state === 'attack' && defender.attack
    && defender.attack.t < defender.attack.move.startup + defender.attack.move.active;
  const dmg = Math.round(move.dmg * attacker.def.powerMult) + (counter ? 3 : 0);
  const dealt = defender.takeHit(dmg, move.push, attacker.x, move.key);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  game.onHit(attacker, defender, move, dealt, undefined, undefined, counter);
}

export function spawnProjectile(owner, game) {
  const dir = owner.facing;
  game.projectiles.push({
    owner, x: owner.x + dir * 52, y: owner.y - 130,
    vx: dir * owner.def.projSpeed, r: owner.def.projRadius, dmg: Math.round(MOVES.special.dmg * owner.def.powerMult),
    dead: false, kind: owner.def.specialKind,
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
      const dealt = foe.takeHit(p.dmg, 7, p.x, 'special');
      p.owner.meter = Math.min(100, p.owner.meter + 10);
      game.onHit(p.owner, foe, MOVES.special, dealt, p.x, p.y - 40, false);
      p.dead = true;
      continue;
    }
    if (p.x < 20 || p.x > 1260 || p.life > 200) p.dead = true;
  }
  // Two specials meeting head-on cancel each other in a burst: a clash.
  const alive = game.projectiles.filter((p) => !p.dead);
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], b = alive[j];
      if (a.owner === b.owner) continue;
      if (Math.abs(a.x - b.x) < a.r + b.r + 6 && Math.abs(a.y - b.y) < 40) {
        a.dead = true; b.dead = true;
        game.onClash((a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    }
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
