// particles.js — hit sparks, dust puffs and shockwave rings. Everything is
// drawn as plain canvas shapes, so the effect layer needs no image assets.

import { FX } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  spark(x, y, color, count = 14, power = 5) {
    for (let i = 0; i < count; i++) {
      if (this.list.length >= FX.maxParticles) return;
      const a = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random() * 0.6) * power;
      // Scatter at spawn so a frozen demo frame still reads as a burst.
      const ox = (Math.random() - 0.5) * 26;
      const oy = (Math.random() - 0.5) * 26;
      this.list.push({
        kind: 'spark', x: x + ox, y: y + oy,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 1.5,
        life: 14 + Math.random() * 10, maxLife: 24,
        size: 3 + Math.random() * 4, color,
      });
    }
  }

  ring(x, y, color) {
    // Spawn half-expanded so the ring reads even on a frozen frame.
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 8, maxLife: 16, size: 6, color });
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      if (this.list.length >= FX.maxParticles) return;
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.8,
        life: 18 + Math.random() * 10, maxLife: 28,
        size: 3 + Math.random() * 4, color: 'rgba(214, 196, 160, 0.55)',
      });
    }
  }

  update() {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.22;
      if (p.kind === 'dust') { p.vy += 0.02; p.vx *= 0.96; }
      if (p.life <= 0) this.list.splice(i, 1);
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        const r = p.size + (p.maxLife - p.life) * 5;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
