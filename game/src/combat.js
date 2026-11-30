// Ember Clash — combat. One clear job: decide when an attack lands, apply the
// damage, and hand the game the juice (hitstop, shake, sparks, sound) to play.

export class Combat {
  constructor(sound, particles) {
    this.sound = sound;
    this.particles = particles;
    this.hitstop = 0;
    this.shake = 0;
    this.projectiles = [];
  }

  boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // One attacker's active hitbox against one defender, once per swing.
  resolveAttack(attacker, defender) {
    const box = attacker.activeHitbox();
    if (!box || attacker.hasHit) return false;
    if (!this.boxesOverlap(box, defender.bodyBox())) return false;
    attacker.hasHit = true;
    const blocked = defender.blocking && defender.state === 'block';
    const move = attacker.attack;

    if (blocked) {
      defender.takeHit(move, attacker, true);
      this.sound.block();
      this.particles.spark(box.x + (attacker.facing === 1 ? box.w : 0), box.y + box.h / 2, '#bfe9ff', 8, 4);
      this.hitstop = 2;
      this.shake = Math.max(this.shake, 2);
      return true;
    }

    defender.takeHit(move, attacker, false);
    attacker.gainMeter(7);
    const cx = box.x + (attacker.facing === 1 ? box.w : 0);
    const cy = box.y + box.h / 2;
    if (move.kind === 'special') {
      this.particles.burst(cx, cy, attacker.char.accent);
      this.sound.special();
      this.hitstop = 6;
      this.shake = 10;
    } else if (move.kind === 'kick') {
      this.particles.spark(cx, cy, '#ffd23e', 16, 6);
      this.sound.kick();
      this.hitstop = 4;
      this.shake = 6;
    } else {
      this.particles.spark(cx, cy, '#ffcf5e', 10, 5);
      this.sound.punch();
      this.hitstop = 3;
      this.shake = 3;
    }
    this.particles.damageNumber(cx, cy - 26, `-${move.damage}`, move.kind === 'special' ? attacker.char.accent : '#ffffff');
    return true;
  }

  // Vex's Storm Bolt: a projectile that flies across the stage.
  spawnProjectile(owner) {
    this.projectiles.push({
      x: owner.x + owner.facing * 30,
      y: owner.y - 70,
      vx: owner.facing * 9,
      owner,
      life: 90,
      damage: owner.char.special.damage,
    });
    this.sound.special();
  }

  updateProjectiles(fighters) {
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      if (Math.random() < 0.6) this.particles.spark(p.x, p.y, '#7fe3ff', 1, 1);
      for (const f of fighters) {
        if (f === p.owner || f.state === 'ko') continue;
        if (this.boxesOverlap({ x: p.x - 12, y: p.y - 12, w: 24, h: 24 }, f.bodyBox())) {
          const blocked = f.blocking && f.state === 'block';
          f.takeHit({ damage: p.damage, hitstun: 20, push: 10 }, p.owner, blocked);
          this.particles.burst(p.x, p.y, '#7fe3ff');
          this.sound.kick();
          this.hitstop = 5;
          this.shake = 8;
          p.life = 0;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < 1000);
  }

  update(fighters) {
    if (this.hitstop > 0) this.hitstop--;
    if (this.shake > 0) this.shake *= 0.82;
    if (this.shake < 0.4) this.shake = 0;
    // A projectile special spawns its bolt at the start of the active window.
    for (const f of fighters) {
      if (f.state === 'special' && f.attack && f.attack.projectile && !f.hasHit &&
          f.stateTime === f.attack.startup) {
        f.hasHit = true; // the bolt itself does the hitting from here
        this.spawnProjectile(f);
      }
    }
    this.resolveAttack(fighters[0], fighters[1]);
    this.resolveAttack(fighters[1], fighters[0]);
    this.updateProjectiles(fighters);
  }
}
