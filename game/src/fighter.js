// One fighter: physics, state machine and move execution. The fighter knows
// how to move, jump, crouch, block and swing, but never decides damage on
// its own; combat.js resolves hits between two fighters.

import {
  BODY_HALF, BODY_HEIGHT, CROUCH_HEIGHT, FLOOR_Y, GRAVITY,
  JUMP_VELOCITY, MAX_HP, MAX_METER, SPECIAL_COST, STAGE_LEFT, STAGE_RIGHT,
  WALK_SPEED, moveData, moveTotal,
} from './config.js';

export const IDLE = 'idle';
export const WALK = 'walk';
export const JUMP = 'jump';
export const CROUCH = 'crouch';
export const ATTACK = 'attack';
export const HIT = 'hit';
export const BLOCKSTUN = 'blockstun';
export const KO = 'ko';
export const WIN = 'win';

export class Fighter {
  constructor(defId, def, x, facing) {
    this.defId = defId;
    this.def = def;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = IDLE;
    this.frame = 0;
    this.move = null;
    this.moveHit = false;
    this.onGround = true;
    this.flash = 0;
    this.walkPhase = 0;
    this.airAttack = false;
    this.stunFrames = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = IDLE;
    this.frame = 0;
    this.move = null;
    this.moveHit = false;
    this.onGround = true;
    this.flash = 0;
    this.airAttack = false;
    this.stunFrames = 0;
  }

  get height() {
    return this.state === CROUCH ? CROUCH_HEIGHT : BODY_HEIGHT;
  }

  // Hurtbox in canvas pixels: [left, top, right, bottom].
  hurtbox() {
    const h = this.height;
    return [this.x - BODY_HALF, this.y - h, this.x + BODY_HALF, this.y];
  }

  // Strike box while a move is in its active frames, else null.
  attackBox() {
    if (this.state !== ATTACK || !this.move) return null;
    const m = moveData(this.defId, this.move);
    if (this.frame < m.startup || this.frame >= m.startup + m.active) return null;
    const front = this.x + this.facing * BODY_HALF;
    const far = front + this.facing * m.range;
    const top = this.move === 'kick' ? this.y - 130 : this.y - 165;
    const bottom = this.move === 'kick' ? this.y - 20 : this.y - 55;
    return [Math.min(front, far), top, Math.max(front, far), bottom];
  }

  get busy() {
    return this.state === ATTACK || this.state === HIT
      || this.state === BLOCKSTUN || this.state === KO || this.state === WIN;
  }

  // Holding away from the opponent while grounded and not mid-move.
  // The fighter faces the opponent, so facing toward them plus holding
  // away is the block.
  isBlocking(awayHeld, opponent) {
    if (!this.onGround || this.busy) return false;
    if (!awayHeld) return false;
    return this.facing === (opponent.x > this.x ? 1 : -1);
  }

  faceOpponent(opponent) {
    if (this.busy || !this.onGround) return;
    this.facing = opponent.x >= this.x ? 1 : -1;
  }

  startMove(name) {
    if (this.busy || !this.onGround && name === 'special') return false;
    if (name === 'special' && this.meter < SPECIAL_COST) return false;
    if (name === 'special') this.meter -= SPECIAL_COST;
    this.state = ATTACK;
    this.frame = 0;
    this.move = name;
    this.moveHit = false;
    this.airAttack = !this.onGround;
    const m = moveData(this.defId, name);
    this.vx = this.facing * m.lunge;
    return true;
  }

  // Called by combat.js when a strike lands clean.
  takeHit(m, attacker, game) {
    this.hp = Math.max(0, this.hp - m.damage);
    this.state = HIT;
    this.frame = 0;
    this.move = null;
    this.stunFrames = m.hitstun;
    this.flash = 4;
    this.vx = attacker.facing * m.push;
    if (m.launch > 0) {
      this.vy = -m.launch;
      this.onGround = false;
    }
    this.meter = Math.min(MAX_METER, this.meter + 5);
    game.onHitLanded(m, attacker, this);
  }

  // Called by combat.js when the strike is blocked.
  takeBlock(m, attacker, game) {
    this.hp = Math.max(0, this.hp - (m.damage >= 11 ? 2 : 1));
    this.state = BLOCKSTUN;
    this.frame = 0;
    this.move = null;
    this.stunFrames = m.blockstun;
    this.vx = attacker.facing * Math.max(2, m.push - 2);
    this.meter = Math.min(MAX_METER, this.meter + 4);
    game.onHitBlocked(m, attacker, this);
  }

  knockOut(game) {
    this.state = KO;
    this.frame = 0;
    this.move = null;
    this.vy = -7;
    this.vx = -this.facing * 3;
    this.onGround = false;
    game.onKnockOut(this);
  }

  update(intent, opponent, sounds) {
    this.frame += 1;
    if (this.flash > 0) this.flash -= 1;

    if (this.state === KO || this.state === WIN) {
      this.applyPhysics();
      return;
    }

    if (this.state === HIT || this.state === BLOCKSTUN) {
      if (this.frame >= this.stunFrames) {
        this.state = IDLE;
        this.frame = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === ATTACK) {
      const total = moveTotal(this.defId, this.move);
      if (this.frame >= total) {
        this.state = this.onGround ? IDLE : JUMP;
        this.frame = 0;
        this.move = null;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    // Free states: idle, walk, jump, crouch, block.
    const toward = opponent.x > this.x ? 1 : -1;
    const awayHeld = intent.move === -toward;
    if (this.onGround) {
      if (intent.jump) {
        this.vy = JUMP_VELOCITY;
        this.onGround = false;
        this.state = JUMP;
        this.frame = 0;
        sounds.play('jump');
      } else if (intent.crouch) {
        this.state = CROUCH;
        this.frame = 0;
        this.vx = 0;
      } else if (awayHeld) {
        // Holding back shows a guard pose and steps back slowly, so a
        // block reads on screen instead of looking like a walk.
        this.state = 'block';
        this.frame = 0;
        this.vx = -toward * WALK_SPEED * 0.7;
      } else if (intent.move !== 0) {
        this.state = WALK;
        this.vx = intent.move * WALK_SPEED;
        this.walkPhase += 1;
      } else {
        this.state = IDLE;
        this.vx = 0;
      }
    }

    if (intent.attack && !this.busy) {
      const started = this.startMove(intent.attack);
      if (started) sounds.play('whiff');
    }

    this.applyPhysics();
    if (this.onGround && this.state === JUMP) {
      this.state = IDLE;
      this.frame = 0;
      sounds.play('land');
    }
    if (this.state === JUMP && this.onGround) this.state = IDLE;
  }

  applyPhysics() {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) {
      if (!this.onGround && this.vy > 8) this.landedHard = true;
      this.y = FLOOR_Y;
      this.vy = 0;
      this.onGround = true;
    }
    if (this.x < STAGE_LEFT) this.x = STAGE_LEFT;
    if (this.x > STAGE_RIGHT) this.x = STAGE_RIGHT;
    if (this.onGround) this.vx *= 0.6;
    if (Math.abs(this.vx) < 0.2 && this.onGround) this.vx = 0;
  }

  // Keep the two bodies from overlapping.
  separateFrom(other) {
    if (!this.onGround && !other.onGround) return;
    const overlap = BODY_HALF * 2 - Math.abs(this.x - other.x);
    if (overlap <= 0) return;
    if (Math.abs(this.y - other.y) > 120) return;
    const push = overlap / 2;
    const dir = this.x < other.x ? -1 : 1;
    this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x + dir * push));
    other.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, other.x - dir * push));
  }
}
