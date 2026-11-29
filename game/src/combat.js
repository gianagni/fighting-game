// Hit resolution and the CPU opponent. resolve() runs once per frame for
// each attacker and answers one question: did a strike that is in its
// active frames touch the other fighter, and was it blocked?

import { moveData } from './config.js';

// A small seeded random source so staged screenshots are deterministic.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function boxesOverlap(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

export function resolveAttack(attacker, defender, game) {
  if (attacker.state !== 'attack' || attacker.moveHit) return;
  const box = attacker.attackBox();
  if (!box) return;
  if (!boxesOverlap(box, defender.hurtbox())) return;
  attacker.moveHit = true;
  const m = moveData(attacker.defId, attacker.move);
  const awayHeld = defender.lastIntent
    ? defender.lastIntent.move === -(defender.x < attacker.x ? 1 : -1) : false;
  const blocked = defender.state !== 'ko'
    && defender.isBlocking(awayHeld, attacker);
  attacker.meter = Math.min(100, attacker.meter + m.meterGain);
  if (blocked) {
    defender.takeBlock(m, attacker, game);
  } else {
    defender.takeHit(m, attacker, game);
  }
}

// A straightforward CPU: close the distance, strike when in range, block
// sometimes, jump rarely, spend meter on the special when it can land.
export class CpuBrain {
  constructor() {
    this.rng = Math.random;
    this.thinkAt = 0;
    this.plan = 'approach';
    this.planUntil = 0;
    this.planStarted = 0;
  }

  decide(me, foe, frame) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const intent = { move: 0, jump: false, crouch: false, attack: null };
    if (frame >= this.planUntil) {
      const roll = this.rng();
      if (foe.state === 'attack' && dist < 200 && roll < 0.45) {
        this.plan = 'block';
      } else if (dist > 150) {
        this.plan = 'approach';
      } else if (roll < 0.12) {
        this.plan = 'retreat';
      } else if (roll < 0.2) {
        this.plan = 'jumpin';
      } else {
        this.plan = 'strike';
      }
      this.planUntil = frame + 18 + Math.floor(this.rng() * 30);
      this.planStarted = frame;
    }
    if (this.plan === 'block') {
      intent.move = -toward;
      return intent;
    }
    if (this.plan === 'retreat') {
      intent.move = -toward;
      return intent;
    }
    if (this.plan === 'jumpin') {
      intent.move = toward;
      intent.jump = frame === this.planStarted;
      return intent;
    }
    if (this.plan === 'approach') {
      intent.move = toward;
      if (dist < 200 && this.rng() < 0.02) intent.jump = true;
      return intent;
    }
    // Strike: pick a move that fits the distance, prefer the special when
    // the meter is full and the opponent is close.
    if (me.meter >= 50 && dist < 170 && this.rng() < 0.5) {
      intent.attack = 'special';
    } else if (dist < 95) {
      intent.attack = this.rng() < 0.55 ? 'jab' : 'heavy';
    } else if (dist < 145) {
      intent.attack = this.rng() < 0.6 ? 'kick' : 'heavy';
    } else {
      intent.move = toward;
    }
    return intent;
  }
}
