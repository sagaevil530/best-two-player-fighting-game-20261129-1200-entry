// Ember Clash — fighters. One clear job: one fighter's body, state machine and
// moves. Two instances fight; combat.js decides when their attacks connect.

import { FLOOR_Y, GRAVITY, MAX_HEALTH, MAX_METER } from './config.js';

let swingCounter = 0;

export class Fighter {
  constructor(charDef, side, x) {
    this.char = charDef;
    this.side = side; // 0 = left player, 1 = right player
    this.facing = side === 0 ? 1 : -1;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.width = 46;
    this.height = 96;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.attack = null; // active move record
    this.swingId = 0;
    this.hasHit = false;
    this.blocking = false;
    this.walkPhase = 0;
    this.onGround = true;
    this.projectiles = [];
  }

  get centerX() { return this.x; }
  get feetY() { return this.y; }
  get bodyTop() { return this.y - this.height; }

  resetForRound(x) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.health = MAX_HEALTH;
    this.meter = Math.min(this.meter, MAX_METER);
    this.state = 'intro';
    this.stateTime = 0;
    this.attack = null;
    this.blocking = false;
    this.projectiles = [];
  }

  isBusy() {
    return ['jab', 'kick', 'special', 'hurt', 'blockstun', 'ko', 'win', 'intro'].includes(this.state);
  }

  isAttacking() {
    return this.state === 'jab' || this.state === 'kick' || this.state === 'special';
  }

  startAttack(kind) {
    const move = this.char[kind];
    if (!move) return;
    this.state = kind;
    this.stateTime = 0;
    this.attack = { kind, ...move };
    this.swingId = ++swingCounter;
    this.hasHit = false;
  }

  takeHit(move, attacker, blocked) {
    if (this.state === 'ko') return;
    if (blocked) {
      this.health = Math.max(1, this.health - 1); // chip damage, never kills
      this.state = 'blockstun';
      this.stateTime = 0;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      this.x += attacker.facing * move.push * 0.6;
    } else {
      this.health = Math.max(0, this.health - move.damage);
      this.state = 'hurt';
      this.stateTime = 0;
      this.hurtFrames = move.hitstun;
      this.meter = Math.min(MAX_METER, this.meter + 5);
      this.x += attacker.facing * move.push;
      if (this.health <= 0) {
        this.state = 'ko';
        this.stateTime = 0;
        this.vy = -7;
      }
    }
  }

  gainMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  update(input, opponent, canAct) {
    this.stateTime++;
    this.blocking = false;

    // Air physics always apply; a KO'd fighter tumbles to the floor.
    if (!this.onGround || this.vy !== 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
      }
    }

    if (this.state === 'ko') {
      this.x += this.vx;
      this.vx *= 0.9;
      return;
    }
    if (this.state === 'win' || this.state === 'intro') return;

    // Attack / stun states count down on their own timers.
    if (this.isAttacking()) {
      const total = this.attack.startup + this.attack.active + this.attack.recovery;
      if (this.stateTime >= total) {
        this.state = 'idle';
        this.stateTime = 0;
        this.attack = null;
      }
      // A special lunge carries the fighter forward during its active frames.
      if (this.state === 'special' && !this.attack.projectile &&
          this.stateTime >= this.attack.startup &&
          this.stateTime < this.attack.startup + this.attack.active) {
        this.x += this.facing * 6;
      }
      return;
    }
    if (this.state === 'hurt') {
      if (this.stateTime >= (this.hurtFrames || 14)) { this.state = 'idle'; this.stateTime = 0; }
      return;
    }
    if (this.state === 'blockstun') {
      if (this.stateTime >= 10) { this.state = 'idle'; this.stateTime = 0; }
      return;
    }
    if (!canAct) return;

    // Free states: idle / walk / jump / crouch / block.
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.down && this.onGround) {
      this.state = 'block';
      this.blocking = true;
    } else if (dir !== 0 && this.onGround) {
      this.state = 'walk';
      this.walkPhase += 0.22;
      this.x += dir * this.char.speed;
    } else if (this.onGround) {
      this.state = 'idle';
    }

    if (input.up && this.onGround) {
      this.vy = -this.char.jumpPower;
      this.onGround = false;
      this.state = 'jump';
      this.stateTime = 0;
      return;
    }
    if (this.onGround) {
      if (input.punch) this.startAttack('jab');
      else if (input.kick) this.startAttack('kick');
      else if (input.special && this.meter >= 50) {
        this.meter -= 50;
        this.startAttack('special');
      }
    } else if (input.kick) {
      this.startAttack('kick'); // air kick: same move, keeps the jump honest
    }
  }

  attackHitstun() {
    return this.hurtFrames || 14;
  }

  // Is the attack in its active window right now, and where does it reach?
  activeHitbox() {
    if (!this.isAttacking() || !this.attack) return null;
    const a = this.attack;
    if (this.stateTime < a.startup || this.stateTime >= a.startup + a.active) return null;
    const reach = a.range;
    const x0 = this.facing === 1 ? this.x + 10 : this.x - 10 - reach;
    const height = this.state === 'kick' ? 46 : 34;
    const y0 = this.y - (this.state === 'kick' ? 78 : 96);
    return { x: x0, y: y0, w: reach, h: height };
  }

  bodyBox() {
    const crouch = this.state === 'block' ? 14 : 0;
    return { x: this.x - this.width / 2, y: this.y - this.height + crouch, w: this.width, h: this.height - crouch };
  }

  clampToArena(opponent) {
    this.x = Math.max(48, Math.min(912, this.x));
    // Bodies never pass through each other.
    const minGap = 44;
    if (Math.abs(this.x - opponent.x) < minGap && Math.abs(this.y - opponent.y) < 80) {
      const push = (minGap - Math.abs(this.x - opponent.x)) / 2;
      if (this.x < opponent.x) { this.x -= push; opponent.x += push; }
      else { this.x += push; opponent.x -= push; }
    }
  }
}
