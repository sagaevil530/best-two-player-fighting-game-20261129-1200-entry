// Ember Clash — render. One clear job: everything drawn on the canvas: the
// dusk arena, the three fighters' silhouettes, the HUD, and every screen.

import { VIEW_W, VIEW_H, FLOOR_Y, CHARACTERS, MAX_HEALTH, MAX_METER } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  // ---------- stage ----------

  drawStage(ctx, t) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#2a1052');
    sky.addColorStop(0.45, '#7a2a6d');
    sky.addColorStop(0.72, '#e2603f');
    sky.addColorStop(1, '#ffb35c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Low sun and its glow.
    const sunX = VIEW_W / 2, sunY = 330;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
    glow.addColorStop(0.4, 'rgba(255, 150, 80, 0.45)');
    glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();

    // Distant mountains.
    ctx.fillStyle = '#3d1a56';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.lineTo(120, 300); ctx.lineTo(240, 368); ctx.lineTo(360, 292);
    ctx.lineTo(500, 372); ctx.lineTo(640, 306); ctx.lineTo(780, 370);
    ctx.lineTo(900, 312); ctx.lineTo(960, 360); ctx.lineTo(960, 460); ctx.lineTo(0, 460);
    ctx.closePath(); ctx.fill();

    // Torii gate silhouette.
    ctx.fillStyle = '#241031';
    ctx.fillRect(398, 250, 164, 14);
    ctx.fillRect(412, 282, 136, 10);
    ctx.fillRect(430, 264, 14, 130);
    ctx.fillRect(516, 264, 14, 130);
    ctx.fillRect(388, 238, 184, 10);

    // Swaying lanterns.
    for (const lx of [150, 810]) {
      const sway = Math.sin(t * 0.02 + lx) * 6;
      ctx.strokeStyle = '#241031';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 120); ctx.lineTo(lx + sway, 168); ctx.stroke();
      ctx.fillStyle = '#ff5a3c';
      roundRect(ctx, lx + sway - 16, 168, 32, 40, 8); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(lx + sway - 16, 182, 32, 6);
      ctx.fillStyle = 'rgba(255,210,62,0.25)';
      ctx.beginPath(); ctx.arc(lx + sway, 188, 34, 0, Math.PI * 2); ctx.fill();
    }

    // Wooden floor.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
    floor.addColorStop(0, '#6b4226');
    floor.addColorStop(1, '#3d2412');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = FLOOR_Y + 12 + i * 11;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 190, 110, 0.16)';
    ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);
  }

  // ---------- fighters ----------

  drawShadow(ctx, f) {
    const h = f.onGround ? 1 : Math.max(0.3, 1 - (FLOOR_Y - f.y) / 260);
    ctx.fillStyle = `rgba(0,0,0,${0.35 * h})`;
    ctx.beginPath();
    ctx.ellipse(f.x, FLOOR_Y + 8, 34 * h, 7 * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFighter(ctx, f) {
    const c = f.char;
    const ctx2 = ctx;
    ctx2.save();
    ctx2.translate(f.x, f.y);
    if (f.state === 'ko') {
      ctx2.rotate(f.facing * Math.PI / 2 * 0.94);
      ctx2.translate(0, -6);
    } else {
      ctx2.scale(f.facing, 1);
      if (f.state === 'hurt') ctx2.rotate(-0.14);
      if (f.state === 'block') ctx2.rotate(0.05);
    }

    const crouch = f.state === 'block' ? 12 : 0;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const armReach = this.attackArmReach(f);
    const legReach = this.attackLegReach(f);

    // Back leg.
    ctx2.strokeStyle = c.dark;
    ctx2.lineWidth = 11;
    ctx2.lineCap = 'round';
    ctx2.beginPath();
    ctx2.moveTo(-4, -52 + crouch);
    ctx2.lineTo(-10 - legSwing * 0.6, 0);
    ctx2.stroke();
    // Front leg (extends on a kick).
    ctx2.beginPath();
    ctx2.moveTo(6, -52 + crouch);
    ctx2.lineTo(10 + legSwing * 0.6 + legReach, -legReach * 0.55);
    ctx2.stroke();

    // Torso.
    ctx2.fillStyle = c.color;
    roundRect(ctx2, -17, -96 + crouch, 36, 50, 12);
    ctx2.fill();
    // Belt / accent sash.
    ctx2.fillStyle = c.accent;
    ctx2.fillRect(-17, -56 + crouch, 36, 6);
    // Chest emblem.
    ctx2.fillStyle = 'rgba(255,255,255,0.85)';
    ctx2.beginPath();
    ctx2.arc(2, -76 + crouch, 5, 0, Math.PI * 2);
    ctx2.fill();

    // Back arm.
    ctx2.strokeStyle = c.dark;
    ctx2.lineWidth = 9;
    ctx2.beginPath();
    ctx2.moveTo(-8, -88 + crouch);
    ctx2.lineTo(-20, -62 + crouch);
    ctx2.stroke();

    // Head.
    const headY = -112 + crouch;
    ctx2.fillStyle = c.skin;
    ctx2.beginPath();
    ctx2.arc(4, headY, 15, 0, Math.PI * 2);
    ctx2.fill();
    // Ears / silhouette per fighter.
    ctx2.fillStyle = c.color;
    if (c.id === 'kira') {
      ctx2.beginPath(); ctx2.moveTo(-6, headY - 10); ctx2.lineTo(-12, headY - 30); ctx2.lineTo(2, headY - 16); ctx2.closePath(); ctx2.fill();
      ctx2.beginPath(); ctx2.moveTo(8, headY - 12); ctx2.lineTo(16, headY - 30); ctx2.lineTo(18, headY - 12); ctx2.closePath(); ctx2.fill();
    } else if (c.id === 'vex') {
      ctx2.beginPath(); ctx2.moveTo(-4, headY - 10); ctx2.lineTo(-10, headY - 38); ctx2.lineTo(0, headY - 14); ctx2.closePath(); ctx2.fill();
      ctx2.beginPath(); ctx2.moveTo(8, headY - 12); ctx2.lineTo(14, headY - 40); ctx2.lineTo(18, headY - 12); ctx2.closePath(); ctx2.fill();
    } else {
      ctx2.beginPath(); ctx2.arc(-8, headY - 10, 7, 0, Math.PI * 2); ctx2.fill();
      ctx2.beginPath(); ctx2.arc(16, headY - 10, 7, 0, Math.PI * 2); ctx2.fill();
      ctx2.fillStyle = c.accent; // headband
      ctx2.fillRect(-11, headY - 16, 30, 5);
    }
    // Eye.
    ctx2.fillStyle = '#1c0f08';
    ctx2.beginPath(); ctx2.arc(11, headY - 2, 2.6, 0, Math.PI * 2); ctx2.fill();

    // Front arm: punches, blocks and victory poses read through this arm.
    const armY = -86 + crouch;
    ctx2.strokeStyle = c.skin;
    ctx2.lineWidth = 10;
    ctx2.beginPath();
    if (f.state === 'win') {
      ctx2.moveTo(6, armY); ctx2.lineTo(26, armY - 34);
    } else if (f.state === 'block') {
      ctx2.moveTo(6, armY); ctx2.lineTo(26, armY + 4);
    } else {
      ctx2.moveTo(6, armY); ctx2.lineTo(16 + armReach, armY + 2);
    }
    ctx2.stroke();
    // Fist.
    ctx2.fillStyle = c.skin;
    ctx2.beginPath();
    if (f.state === 'win') ctx2.arc(26, armY - 34, 7, 0, Math.PI * 2);
    else if (f.state === 'block') ctx2.arc(26, armY + 4, 7, 0, Math.PI * 2);
    else ctx2.arc(16 + armReach, armY + 2, 7, 0, Math.PI * 2);
    ctx2.fill();

    // Tail / scarf flourish per fighter.
    if (c.id === 'kira') {
      ctx2.strokeStyle = c.color;
      ctx2.lineWidth = 12;
      ctx2.beginPath();
      ctx2.moveTo(-16, -58 + crouch);
      ctx2.quadraticCurveTo(-38, -66 + crouch + Math.sin(this.time * 0.05) * 4, -34, -84 + crouch);
      ctx2.stroke();
      ctx2.fillStyle = '#fff';
      ctx2.beginPath(); ctx2.arc(-34, -84 + crouch, 6, 0, Math.PI * 2); ctx2.fill();
    } else if (c.id === 'vex') {
      ctx2.strokeStyle = c.accent;
      ctx2.lineWidth = 7;
      ctx2.beginPath();
      ctx2.moveTo(-14, -88 + crouch);
      ctx2.quadraticCurveTo(-34, -80 + crouch + Math.sin(this.time * 0.06) * 5, -30, -64 + crouch);
      ctx2.stroke();
    }

    ctx2.restore();

    // Hit flash while hurt.
    if (f.state === 'hurt' && f.stateTime < 5) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 55, 30, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  attackArmReach(f) {
    if (f.state === 'jab' && f.attack) {
      const p = this.attackProgress(f);
      return Math.sin(Math.min(1, p) * Math.PI) * 34;
    }
    if (f.state === 'special' && f.attack && !f.attack.projectile) {
      const p = this.attackProgress(f);
      return Math.sin(Math.min(1, p) * Math.PI) * 40;
    }
    return 0;
  }

  attackLegReach(f) {
    if (f.state === 'kick' && f.attack) {
      const p = this.attackProgress(f);
      return Math.sin(Math.min(1, p) * Math.PI) * 52;
    }
    return 0;
  }

  attackProgress(f) {
    if (!f.attack) return 0;
    return f.stateTime / (f.attack.startup + f.attack.active + f.attack.recovery);
  }

  // ---------- HUD ----------

  drawHUD(ctx, game) {
    const [p1, p2] = game.fighters;
    const pad = 24;
    const bw = 360, bh = 22;

    // Health bars.
    bar(ctx, pad, 20, bw, bh, p1.health / MAX_HEALTH, p1.health > 30 ? '#ffcf3d' : '#ff4d3d', 'rgba(20,8,20,0.8)');
    bar(ctx, VIEW_W - pad - bw, 20, bw, bh, p2.health / MAX_HEALTH, p2.health > 30 ? '#ffcf3d' : '#ff4d3d', 'rgba(20,8,20,0.8)');
    // Health bar end caps.
    ctx.fillStyle = p1.char.color;
    ctx.fillRect(pad - 4, 18, 6, 26);
    ctx.fillStyle = p2.char.color;
    ctx.fillRect(VIEW_W - pad - 2, 18, 6, 26);

    // Names and round pips.
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${p1.char.name} · ${p1.char.title}`, pad, 64);
    ctx.textAlign = 'right';
    ctx.fillText(`${p2.char.name} · ${p2.char.title}`, VIEW_W - pad, 64);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(pad + 10 + i * 22, 78, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(VIEW_W - pad - 10 - i * 22, 78, 7, 0, Math.PI * 2); ctx.fill();
    }

    // Timer.
    ctx.fillStyle = 'rgba(20,8,20,0.85)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 42, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 42, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), VIEW_W / 2, 51);

    // Meters.
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('SPECIAL — 50 to unleash', pad, 498);
    bar(ctx, pad, 504, 180, 10, p1.meter / MAX_METER, p1.char.accent, 'rgba(20,8,20,0.8)');
    ctx.textAlign = 'right';
    ctx.fillText('SPECIAL — 50 to unleash', VIEW_W - pad, 498);
    bar(ctx, VIEW_W - pad - 180, 504, 180, 10, p2.meter / MAX_METER, p2.char.accent, 'rgba(20,8,20,0.8)');

    // Controls reminder.
    ctx.textAlign = 'center';
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special      P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special', VIEW_W / 2, 534);
  }

  drawBanner(ctx, main, sub, color = '#ffd23e') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,8,0,0.9)';
    ctx.strokeText(main, VIEW_W / 2, 240);
    ctx.fillStyle = color;
    ctx.fillText(main, VIEW_W / 2, 240);
    if (sub) {
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, VIEW_W / 2, 284);
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, VIEW_W / 2, 284);
    }
    ctx.restore();
  }

  // ---------- screens ----------

  drawTitle(ctx, t) {
    ctx.save();
    // A dim backdrop panel keeps the title text clear of the gate silhouette.
    ctx.fillStyle = 'rgba(13,7,20,0.66)';
    roundRect(ctx, 60, 88, VIEW_W - 120, 200, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    const bob = Math.sin(t * 0.03) * 6;
    ctx.shadowColor = 'rgba(255,110,40,0.8)';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#2a0a00';
    ctx.strokeText('EMBER CLASH', VIEW_W / 2, 190 + bob);
    const grad = ctx.createLinearGradient(0, 110, 0, 200);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(0.5, '#ffb35c');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', VIEW_W / 2, 190 + bob);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 232 + bob);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Three original fighters. One arena. First to two rounds takes the night.', VIEW_W / 2, 262 + bob);

    // Roster strip.
    CHARACTERS.forEach((c, i) => {
      const x = 280 + i * 200;
      ctx.fillStyle = 'rgba(20,8,20,0.55)';
      roundRect(ctx, x - 78, 300, 156, 92, 12); ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 3;
      roundRect(ctx, x - 78, 300, 156, 92, 12); ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.arc(x, 332, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.fillText(c.name, x, 366);
      ctx.font = '13px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(c.title, x, 384);
    });

    // Pulsing prompt: always visible, never blinking off entirely.
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.05);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW_W / 2, 448);
    ctx.globalAlpha = 1;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', VIEW_W / 2, 488);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special      M mute', VIEW_W / 2, 510);
    ctx.restore();
  }

  drawSelect(ctx, game, t) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(20,8,0,0.9)';
    ctx.strokeText('CHOOSE YOUR FIGHTER', VIEW_W / 2, 84);
    ctx.fillText('CHOOSE YOUR FIGHTER', VIEW_W / 2, 84);

    for (let p = 0; p < 2; p++) {
      const cx = p === 0 ? 250 : 710;
      const sel = game.selectIndex[p];
      const locked = game.selectLocked[p];
      const c = CHARACTERS[sel];
      ctx.fillStyle = locked ? 'rgba(20,8,20,0.75)' : 'rgba(20,8,20,0.45)';
      roundRect(ctx, cx - 190, 110, 380, 380, 16); ctx.fill();
      ctx.strokeStyle = locked ? '#ffd23e' : c.color;
      ctx.lineWidth = locked ? 5 : 3;
      roundRect(ctx, cx - 190, 110, 380, 380, 16); ctx.stroke();

      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = p === 0 ? '#ffb35c' : '#7fe3ff';
      ctx.fillText(p === 0 ? 'PLAYER 1' : 'PLAYER 2', cx, 146);

      // Big portrait: reuse the fighter drawing on a pedestal, sized so the
      // ears clear the PLAYER label above.
      const ghost = { char: c, x: cx, y: 345, state: 'idle', stateTime: 0, walkPhase: 0, facing: p === 0 ? 1 : -1, onGround: true, attack: null };
      ctx.save();
      ctx.scale(1.25, 1.25);
      ctx.translate(cx / 1.25 - cx, 345 / 1.25 - 345);
      this.drawFighter(ctx, ghost);
      ctx.restore();

      ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
      ctx.fillStyle = c.color;
      ctx.fillText(c.name, cx, 372);
      ctx.font = '17px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(c.title, cx, 394);

      // Stat bars: power / reach / speed as five pips each.
      const stats = [['POWER', c.power], ['REACH', c.reach], ['SPEED', c.speedStat]];
      stats.forEach(([label, val], i) => {
        const y = 410 + i * 16;
        ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fff';
        ctx.fillText(label, cx - 120, y);
        for (let pip = 0; pip < 5; pip++) {
          ctx.fillStyle = pip < val ? c.color : 'rgba(255,255,255,0.2)';
          ctx.fillRect(cx - 52 + pip * 22, y - 10, 18, 10);
        }
      });
      ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      ctx.fillText('SPECIAL', cx - 120, 470);
      ctx.fillText(c.special.name, cx - 40, 470);
      ctx.textAlign = 'center';
      ctx.font = '14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(locked ? 'LOCKED IN!' : (p === 0 ? 'A/D pick · F lock in' : '←/→ pick · K lock in'), cx, 484);
    }

    // Centre arrows between the panels.
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('VS', VIEW_W / 2, 300);
    ctx.restore();
  }

  drawMatchEnd(ctx, game, t) {
    const winner = game.fighters[game.matchWinner];
    ctx.save();
    ctx.fillStyle = 'rgba(10,4,18,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(20,8,0,0.9)';
    ctx.strokeText(`${winner.char.name} WINS!`, VIEW_W / 2, 220);
    ctx.fillStyle = winner.char.color;
    ctx.fillText(`${winner.char.name} WINS!`, VIEW_W / 2, 220);
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${winner.char.title} takes the night — ${game.fighters[0].roundsWon} : ${game.fighters[1].roundsWon}`, VIEW_W / 2, 264);
    if (Math.floor(t / 30) % 2 === 0) {
      ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('PRESS ENTER FOR A REMATCH', VIEW_W / 2, 330);
    }
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,4,18,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('PAUSED', VIEW_W / 2, 280);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, 316);
    ctx.restore();
  }
}
