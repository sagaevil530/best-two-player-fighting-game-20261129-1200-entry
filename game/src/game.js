// Ember Clash — game. One clear job: the state machine and the loop. Title,
// character select, rounds, timer, KO, match end — and the demo modes the
// screenshots are taken in. Everything else is a module it calls.

import {
  VIEW_W, VIEW_H, FLOOR_Y, CHARACTERS, ROUND_TIME, ROUNDS_TO_WIN,
  MAX_HEALTH,
} from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { Particles } from './particles.js';
import { Fighter } from './fighters.js';
import { Combat } from './combat.js';
import { Renderer } from './render.js';
import { AIController } from './ai.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.sound = new SoundFX();
    this.particles = new Particles();
    this.combat = new Combat(this.sound, this.particles);
    this.renderer = new Renderer(canvas);
    this.ai = [new AIController(), new AIController()];
    this.time = 0;
    this.state = 'title'; // title | select | intro | fight | roundEnd | matchEnd
    this.stateTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.fighters = [];
    this.selectIndex = [0, 1];
    this.selectLocked = [false, false];
    this.matchWinner = 0;
    this.roundWinner = -1;
    this.paused = false;
    this.attract = false;
    this.demo = null;
    this.shakeX = 0;
    this.shakeY = 0;
    this.slowmo = 0;
    this.lastTick = 0;

    this.input.onFirstGesture = () => {
      this.sound.ensure();
      this.sound.startMusic();
    };
  }

  // URL modes: ?demo=fight (AI vs AI, straight into a round),
  // ?demo=ko (a round about to end in a K.O.), ?demo=select, or plain title.
  applyDemoMode(params) {
    const demo = params.get('demo');
    if (demo === 'fight' || demo === 'ko') {
      this.demo = demo;
      this.attract = true;
      this.selectIndex = [0, 2];
      this.startMatch();
      if (demo === 'ko') {
        this.fighters[1].health = 6;
        this.fighters[1].meter = 0;
        this.fighters[0].meter = 80;
        this.fighters[0].x = 430;
        this.fighters[1].x = 560;
      } else {
        this.fighters[0].x = 340;
        this.fighters[1].x = 620;
      }
      this.state = 'fight';
      this.stateTime = 0;
      // Demo modes skip the intro: the bell has already rung.
      for (const f of this.fighters) {
        f.state = 'idle';
        f.stateTime = 0;
      }
    } else if (demo === 'select') {
      this.demo = demo;
      this.state = 'select';
      this.stateTime = 0;
    }
  }

  startMatch() {
    this.fighters = [
      new Fighter(CHARACTERS[this.selectIndex[0]], 0, 300),
      new Fighter(CHARACTERS[this.selectIndex[1]], 1, 660),
    ];
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.fighters[0].resetForRound(300);
    this.fighters[1].resetForRound(660);
    this.fighters[0].facing = 1;
    this.fighters[1].facing = -1;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.roundWinner = -1;
    this.combat.projectiles = [];
    this.state = 'intro';
    this.stateTime = 0;
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner >= 0) {
      this.fighters[winner].roundsWon++;
      this.fighters[winner].state = 'win';
      this.fighters[winner].stateTime = 0;
      if (this.fighters[winner].roundsWon >= ROUNDS_TO_WIN) {
        this.matchWinner = winner;
        this.state = 'roundEnd';
        this.stateTime = 0;
        this.sound.roundWin();
        return;
      }
    }
    this.state = 'roundEnd';
    this.stateTime = 0;
    this.sound.roundWin();
  }

  update() {
    this.time++;
    this.stateTime++;
    this.renderer.time = this.time;

    // Ambient embers drift up through the arena on every screen.
    if (this.time % 6 === 0) {
      this.particles.ember(40 + Math.random() * (VIEW_W - 80), VIEW_H - 10);
    }
    this.particles.update();

    if (this.input.global('mute')) {
      this.sound.setMuted(!this.sound.muted);
    }

    switch (this.state) {
      case 'title': this.updateTitle(); break;
      case 'select': this.updateSelect(); break;
      case 'intro': this.updateIntro(); break;
      case 'fight': this.updateFight(); break;
      case 'roundEnd': this.updateRoundEnd(); break;
      case 'matchEnd': this.updateMatchEnd(); break;
      default: break;
    }

    this.input.endFrame();
  }

  updateTitle() {
    if (this.input.global('start')) {
      this.sound.confirm();
      this.state = 'select';
      this.stateTime = 0;
    }
  }

  updateSelect() {
    const keys = this.input;
    for (let p = 0; p < 2; p++) {
      if (this.selectLocked[p]) continue;
      const map = p === 0
        ? { left: 'KeyA', right: 'KeyD', confirm: 'KeyF' }
        : { left: 'ArrowLeft', right: 'ArrowRight', confirm: 'KeyK' };
      // Edge-triggered cycling: a held key moves the cursor exactly once.
      if (keys.pressed.has(map.left)) { this.selectIndex[p] = (this.selectIndex[p] + CHARACTERS.length - 1) % CHARACTERS.length; this.sound.select(); }
      if (keys.pressed.has(map.right)) { this.selectIndex[p] = (this.selectIndex[p] + 1) % CHARACTERS.length; this.sound.select(); }
      if (keys.pressed.has(map.confirm)) {
        this.selectLocked[p] = true;
        this.sound.confirm();
      }
    }
    if (this.selectLocked[0] && this.selectLocked[1]) {
      this.startMatch();
    }
  }

  updateIntro() {
    // Fighters face each other and wait for the bell.
    if (this.stateTime === 1) this.sound.bell();
    if (this.stateTime > 75) {
      // The bell frees both fighters from their intro stance.
      for (const f of this.fighters) {
        f.state = 'idle';
        f.stateTime = 0;
      }
      this.state = 'fight';
      this.stateTime = 0;
    }
  }

  updateFight() {
    if (this.input.global('pause')) {
      this.paused = !this.paused;
      return;
    }
    if (this.paused) return;

    // Hitstop freezes the fighters for a few frames after a clean hit.
    if (this.combat.hitstop > 0) {
      this.combat.hitstop--;
      return;
    }
    // Slow motion right after a KO so the finish lands.
    const step = this.slowmo > 0 ? 0.4 : 1;
    if (this.slowmo > 0) this.slowmo--;

    // Round timer ticks once a second.
    this.timerAcc += step / 60;
    if (this.timerAcc >= 1) {
      this.timerAcc -= 1;
      this.timer -= 1;
    }

    const [p1, p2] = this.fighters;
    // Face each other whenever both are standing.
    if (p1.onGround && p2.onGround && p1.state !== 'ko' && p2.state !== 'ko') {
      p1.facing = p1.x < p2.x ? 1 : -1;
      p2.facing = p2.x < p1.x ? 1 : -1;
    }

    const input1 = this.attract ? this.ai[0].decide(p1, p2) : this.input.player(0);
    const input2 = this.attract ? this.ai[1].decide(p2, p1) : this.input.player(1);
    p1.update(input1, p2, true);
    p2.update(input2, p1, true);
    p1.clampToArena(p2);
    p2.clampToArena(p1);

    // Footstep / landing dust.
    for (const f of this.fighters) {
      if (f.state === 'walk' && this.time % 18 === 0) this.particles.dust(f.x, FLOOR_Y, 1);
      if (f.onGround && f.vy === 0 && f.state === 'jump') this.particles.dust(f.x, FLOOR_Y, 4);
    }

    this.combat.update(this.fighters);

    // KO or time-up ends the round.
    if (p1.health <= 0 || p2.health <= 0) {
      const winner = p1.health <= 0 ? 1 : 0;
      if (p1.health <= 0 && p2.health <= 0) {
        this.endRound(-1); // double KO: replay the round
      } else {
        this.sound.ko();
        this.slowmo = 40;
        this.endRound(winner);
      }
      return;
    }
    if (this.timer <= 0) {
      if (p1.health === p2.health) this.endRound(-1);
      else this.endRound(p1.health > p2.health ? 0 : 1);
    }
  }

  updateRoundEnd() {
    // The loser stays down and the winner celebrates while the round settles.
    const idle = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, confirm: false };
    this.fighters[0].update(idle, this.fighters[1], false);
    this.fighters[1].update(idle, this.fighters[0], false);
    if (this.stateTime > 150) {
      if (this.fighters[this.matchWinner] && this.fighters[this.matchWinner].roundsWon >= ROUNDS_TO_WIN && this.matchWinner >= 0) {
        this.state = 'matchEnd';
        this.stateTime = 0;
      } else if (this.roundWinner === -1) {
        this.startRound(); // drawn round: replay it
      } else if (this.fighters[0].roundsWon >= ROUNDS_TO_WIN || this.fighters[1].roundsWon >= ROUNDS_TO_WIN) {
        this.matchWinner = this.fighters[0].roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
        this.state = 'matchEnd';
        this.stateTime = 0;
      } else {
        this.round++;
        this.startRound();
      }
    }
  }

  updateMatchEnd() {
    if (this.input.global('start')) {
      this.sound.confirm();
      this.fighters[0].roundsWon = 0;
      this.fighters[1].roundsWon = 0;
      this.round = 1;
      this.startRound();
    }
  }

  // ---------- drawing ----------

  draw() {
    const ctx = this.ctx;
    ctx.save();
    // Screen shake from the combat system.
    const s = this.combat.shake;
    if (s > 0) {
      this.shakeX = (Math.random() - 0.5) * s;
      this.shakeY = (Math.random() - 0.5) * s;
      ctx.translate(this.shakeX, this.shakeY);
    }
    this.renderer.drawStage(ctx, this.time);

    if (this.state === 'title') {
      this.renderer.drawTitle(ctx, this.time);
    } else if (this.state === 'select') {
      this.renderer.drawSelect(ctx, this, this.time);
    } else {
      // Fighters and HUD for intro / fight / round end / match end.
      for (const f of this.fighters) this.renderer.drawShadow(ctx, f);
      for (const f of this.fighters) this.renderer.drawFighter(ctx, f);
      this.combat.projectiles.forEach((p) => {
        ctx.fillStyle = '#7fe3ff';
        ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
      });
      this.renderer.drawHUD(ctx, this);

      if (this.state === 'intro') {
        this.renderer.drawBanner(ctx, `ROUND ${this.round}`, 'First to two rounds', '#ffd23e');
      } else if (this.state === 'fight' && this.stateTime < 50) {
        this.renderer.drawBanner(ctx, 'FIGHT!', '', '#ff5a3c');
      } else if (this.state === 'roundEnd') {
        const loserDown = this.fighters.some((f) => f.health <= 0);
        if (this.roundWinner >= 0 && loserDown) {
          this.renderer.drawBanner(ctx, 'K.O.!', `${this.fighters[this.roundWinner].char.name} takes round ${this.round}`, '#ff4d3d');
        } else if (this.roundWinner >= 0) {
          this.renderer.drawBanner(ctx, 'TIME UP', `${this.fighters[this.roundWinner].char.name} takes round ${this.round}`, '#ffd23e');
        } else {
          this.renderer.drawBanner(ctx, 'DRAW', 'The round is replayed', '#fff');
        }
      } else if (this.state === 'matchEnd') {
        this.renderer.drawMatchEnd(ctx, this, this.time);
      }
    }

    // Ambient embers and sparks drift over every screen, title included.
    this.particles.draw(ctx);
    ctx.restore();

    if (this.paused) this.renderer.drawPaused(ctx);
  }

  // ---------- main loop ----------

  run() {
    const tick = (now) => {
      // Fixed 60 Hz simulation, decoupled from the display's refresh rate.
      if (!this.lastTick) this.lastTick = now;
      let elapsed = now - this.lastTick;
      this.lastTick = now;
      if (elapsed > 250) elapsed = 250;
      this.acc = (this.acc || 0) + elapsed;
      while (this.acc >= 1000 / 60) {
        this.acc -= 1000 / 60;
        this.update();
      }
      this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
