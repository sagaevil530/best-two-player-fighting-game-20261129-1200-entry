// Ember Clash — AI. One clear job: drive a fighter in attract mode and in the
// demo shots, so the game plays itself and always shows a real fight.

export class AIController {
  constructor() {
    this.thinkTimer = 0;
    this.plan = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
    this.holdTimer = 0;
  }

  // Returns an input-shaped object, just like Input.player() does.
  decide(self, opponent) {
    const out = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, confirm: false };
    if (self.state === 'ko' || self.state === 'win') return out;

    const dist = Math.abs(self.x - opponent.x);
    const toward = opponent.x > self.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';

    this.thinkTimer--;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 12 + Math.floor(Math.random() * 18);
      this.plan = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
      const oppAttacking = opponent.isAttacking();
      const roll = Math.random();

      if (oppAttacking && dist < 110 && roll < 0.45) {
        this.plan.down = true; // read the attack, block it
      } else if (dist > 95) {
        this.plan[toward] = true; // close the gap
        if (roll < 0.12) this.plan.up = true; // hop in sometimes
        if (roll > 0.9 && self.meter >= 50) this.plan.special = true;
      } else if (dist <= 95) {
        if (roll < 0.4) this.plan.punch = true;
        else if (roll < 0.7) this.plan.kick = true;
        else if (roll < 0.78 && self.meter >= 50) this.plan.special = true;
        else if (roll < 0.88) this.plan[away] = true; // back off, reset spacing
        else this.plan.down = true; // bait
      }
      this.holdTimer = 10 + Math.floor(Math.random() * 14);
    }

    this.holdTimer--;
    if (this.holdTimer <= 0) {
      this.plan.left = false;
      this.plan.right = false;
      this.plan.down = false;
    }
    return { ...out, ...this.plan };
  }
}
