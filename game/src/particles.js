// Ember Clash — particles. One clear job: hit sparks, dust, embers and the
// floating damage numbers that make a landed hit read at a glance.

export class Particles {
  constructor() {
    this.list = [];
  }

  spark(x, y, color, count = 14, speed = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.9);
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: 14 + Math.random() * 10, maxLife: 24,
        size: 2 + Math.random() * 3.5, color,
      });
    }
  }

  burst(x, y, color) {
    this.spark(x, y, color, 26, 8);
    this.spark(x, y, '#ffffff', 8, 4);
    this.list.push({ kind: 'ring', x, y, life: 12, maxLife: 12, size: 6, color });
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2, vy: -0.4 - Math.random() * 0.8,
        life: 18 + Math.random() * 10, maxLife: 28,
        size: 3 + Math.random() * 4, color: '#c9a37e',
      });
    }
  }

  damageNumber(x, y, text, color = '#ffffff') {
    this.list.push({ kind: 'text', x, y, vx: 0, vy: -1.4, life: 34, maxLife: 34, size: 17, color, text });
  }

  ember(x, y) {
    this.list.push({
      kind: 'ember', x, y,
      vx: (Math.random() - 0.5) * 0.4, vy: -0.5 - Math.random() * 0.7,
      life: 90 + Math.random() * 90, maxLife: 180,
      size: 1.5 + Math.random() * 2.5, color: Math.random() < 0.5 ? '#ff9a3d' : '#ffd23e',
    });
  }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark' || p.kind === 'dust') p.vy += 0.18;
      if (p.kind === 'ring') p.size += 3.2;
      p.life--;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, alpha * 1.6);
        ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(20,8,0,0.9)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'ember') {
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}
