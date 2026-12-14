/* Monster Survival — havuzlanmış parçacık sistemi + kalıcı zemin lekeleri */
(function (MS) {
  'use strict';
  const U = MS.U, TAU = U.TAU;

  const glowCache = new Map();
  function glowSprite(color) {
    let c = glowCache.get(color);
    if (c) return c;
    c = U.makeCanvas(64, 64);
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, U.rgba(color, 1)); gr.addColorStop(0.22, U.rgba(color, 0.65)); gr.addColorStop(1, U.rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache.set(color, c);
    return c;
  }
  MS.glowSprite = glowSprite;
  let darkSprite = null;
  function getDark() {
    if (darkSprite) return darkSprite;
    darkSprite = U.makeCanvas(64, 64);
    const g = darkSprite.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return darkSprite;
  }
  const FLAME_COLS = ['#fff2b0', '#ffd23b', '#ff9a2e', '#ff5a1f', '#c42a12'];

  class Particles {
    constructor(max) {
      this.max = max; this.list = []; this.i = 0;
      for (let k = 0; k < max; k++) this.list.push({ on: false });
      this.decals = []; this.maxDecals = 260; this.di = 0;
      this.q = MS.settings && MS.settings.fx === 'low' ? 0.5 : 1;
    }
    n(c) { return Math.max(1, Math.round(c * this.q)); }
    spawn(o) {
      let p = null;
      for (let k = 0; k < 10; k++) {
        const c = this.list[this.i]; this.i = (this.i + 1) % this.max;
        if (!c.on) { p = c; break; }
      }
      if (!p) { p = this.list[this.i]; this.i = (this.i + 1) % this.max; }
      p.on = true; p.t = 0;
      p.x = o.x; p.y = o.y; p.vx = o.vx || 0; p.vy = o.vy || 0;
      p.life = o.life || 0.5; p.size = o.size || 3; p.size2 = o.size2 !== undefined ? o.size2 : p.size * 0.2;
      p.color = o.color || '#fff'; p.type = o.type || 'dot'; p.drag = o.drag !== undefined ? o.drag : 3;
      p.add = !!o.add; p.rot = o.rot || 0; p.vr = o.vr || 0; p.alpha = o.alpha !== undefined ? o.alpha : 1;
      p.text = o.text || null; p.decal = o.decal || null; p.width = o.width || 2; p.z = o.z || 0; p.vz = o.vz || 0;
      return p;
    }
    update(dt) {
      const L = this.list;
      for (let k = 0; k < L.length; k++) {
        const p = L[k];
        if (!p.on) continue;
        p.t += dt;
        if (p.t >= p.life) {
          p.on = false;
          if (p.decal) this.decal(p.x, p.y, p.decal.r, p.decal.c, 'blood');
          continue;
        }
        const dr = Math.exp(-p.drag * dt);
        p.vx *= dr; p.vy *= dr;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.vz !== 0 || p.z > 0) {
          p.vz -= 700 * dt; p.z += p.vz * dt;
          if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) > 60 ? -p.vz * 0.35 : 0; p.vx *= 0.55; p.vy *= 0.55; p.vr *= 0.5; }
        }
      }
      for (let k = 0; k < this.decals.length; k++) this.decals[k].age += dt;
    }

    /* ---------- kalıcı lekeler ---------- */
    decal(x, y, r, color, kind) {
      const blobs = [];
      const n = kind === 'blood' ? 3 + (Math.random() * 3 | 0) : 1;
      for (let k = 0; k < n; k++) blobs.push([U.rand(-r, r) * 0.6, U.rand(-r, r) * 0.6, r * U.rand(0.35, 0.8)]);
      const d = { x, y, r, c: color, kind, age: 0, blobs };
      if (this.decals.length < this.maxDecals) this.decals.push(d);
      else { this.decals[this.di] = d; this.di = (this.di + 1) % this.maxDecals; }
    }
    drawDecals(ctx, v) {
      const D = this.decals;
      for (let k = 0; k < D.length; k++) {
        const d = D[k];
        if (d.x + d.r * 2 < v.x0 || d.x - d.r * 2 > v.x1 || d.y + d.r * 2 < v.y0 || d.y - d.r * 2 > v.y1) continue;
        const fade = d.age > 50 ? Math.max(0, 1 - (d.age - 50) / 20) : 1;
        if (fade <= 0) continue;
        if (d.kind === 'scorch') {
          ctx.globalAlpha = fade;
          ctx.drawImage(getDark(), d.x - d.r * 1.4, d.y - d.r * 1.4, d.r * 2.8, d.r * 2.8);
        } else {
          ctx.globalAlpha = 0.72 * fade;
          ctx.fillStyle = d.c;
          for (const b of d.blobs) { ctx.beginPath(); ctx.arc(d.x + b[0], d.y + b[1], b[2], 0, TAU); ctx.fill(); }
        }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- çizim ---------- */
    draw(ctx, v, addPass) {
      const L = this.list;
      for (let k = 0; k < L.length; k++) {
        const p = L[k];
        if (!p.on || p.add !== addPass) continue;
        if (p.x < v.x0 - 80 || p.x > v.x1 + 80 || p.y < v.y0 - 80 || p.y > v.y1 + 80) continue;
        const f = p.t / p.life;
        switch (p.type) {
          case 'dot': {
            const s = p.size + (p.size2 - p.size) * f;
            ctx.globalAlpha = p.alpha * (1 - f * 0.4);
            ctx.fillStyle = p.color;
            if (s < 2.2) ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2);
            else { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); }
            break;
          }
          case 'spark': {
            ctx.globalAlpha = p.alpha * (1 - f);
            ctx.strokeStyle = p.color; ctx.lineWidth = p.width * (1 - f * 0.6);
            ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.lineTo(p.x, p.y); ctx.stroke();
            break;
          }
          case 'glow': {
            const s = p.size + (p.size2 - p.size) * f;
            ctx.globalAlpha = p.alpha * (1 - f);
            ctx.drawImage(glowSprite(p.color), p.x - s, p.y - s, s * 2, s * 2);
            break;
          }
          case 'flame': {
            const s = p.size + (p.size2 - p.size) * f;
            ctx.globalAlpha = p.alpha * (1 - f * f);
            ctx.drawImage(glowSprite(FLAME_COLS[Math.min(4, (f * 5) | 0)]), p.x - s, p.y - s, s * 2, s * 2);
            break;
          }
          case 'smoke': {
            const s = p.size + (p.size2 - p.size) * f;
            ctx.globalAlpha = p.alpha * (1 - f);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
            break;
          }
          case 'ring': {
            const e = U.easeOutCubic(f), r = p.size + (p.size2 - p.size) * e;
            ctx.globalAlpha = p.alpha * (1 - f);
            ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(0.5, p.width * (1 - f));
            ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
            break;
          }
          case 'chunk': case 'debris': case 'shell': {
            ctx.globalAlpha = p.alpha * (f > 0.75 ? (1 - f) * 4 : 1);
            ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.type === 'shell') ctx.fillRect(-2.5, -1, 5, 2);
            else if (p.type === 'chunk') { ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.65, 0, 0, TAU); ctx.fill(); }
            else ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
            ctx.restore();
            break;
          }
          case 'text': {
            ctx.globalAlpha = p.alpha * (1 - f * f);
            const sc = f < 0.12 ? 0.6 + f / 0.12 * 0.5 : 1.1 - Math.min(0.1, (f - 0.12));
            ctx.font = '800 ' + Math.round(p.size * sc) + 'px Bahnschrift, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
            ctx.strokeText(p.text, p.x, p.y);
            ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
            break;
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- hazır efektler ---------- */
    blood(x, y, ang, count, color, spd) {
      spd = spd || 180;
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = ang + U.rand(-0.75, 0.75), s = U.rand(0.25, 1) * spd;
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.25, 0.55), size: U.rand(1.4, 3.4), size2: 1, color, drag: 5, decal: Math.random() < 0.2 ? { r: U.rand(2, 5), c: color } : null });
      }
    }
    sparks(x, y, ang, count, color, spread, spd) {
      spread = spread || 0.8; spd = spd || 380;
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = ang + U.rand(-spread, spread), s = U.rand(0.4, 1) * spd;
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.12, 0.3), color: color || '#ffd27a', type: 'spark', add: true, width: 1.6, drag: 6 });
      }
    }
    muzzle(x, y, ang, color) {
      this.spawn({ x, y, life: 0.07, size: 30, size2: 18, color: color || '#ffcf6b', type: 'glow', add: true });
      this.spawn({ x: x + Math.cos(ang) * 6, y: y + Math.sin(ang) * 6, life: 0.05, size: 14, size2: 8, color: '#ffffff', type: 'glow', add: true });
      for (let k = 0; k < 3; k++) {
        const a = ang + U.rand(-0.35, 0.35), s = U.rand(300, 600);
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.06, color: '#fff2b0', type: 'spark', add: true, width: 2.2, drag: 2 });
      }
      if (Math.random() < 0.5) this.spawn({ x, y, vx: Math.cos(ang) * 40, vy: Math.sin(ang) * 40, life: 0.5, size: 3, size2: 9, color: 'rgba(160,160,150,0.25)', type: 'smoke', drag: 2 });
    }
    shell(x, y, ang) {
      if (this.q < 1 && Math.random() < 0.5) return;
      const a = ang + Math.PI / 2 + U.rand(-0.4, 0.4), s = U.rand(90, 160);
      this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.9, color: '#d4a84a', type: 'shell', drag: 3.5, z: 8, vz: U.rand(90, 160), rot: ang, vr: U.rand(-25, 25) });
    }
    glow(x, y, size, color, life) { this.spawn({ x, y, life: life || 0.3, size, size2: size * 0.6, color, type: 'glow', add: true }); }
    ring(x, y, r0, r1, color, life, width) { this.spawn({ x, y, life: life || 0.4, size: r0, size2: r1, color, type: 'ring', add: true, width: width || 4 }); }
    text(x, y, str, color, size) { this.spawn({ x, y, vy: -55, life: 0.9, size: size || 14, color: color || '#fff', type: 'text', text: str, drag: 1.5 }); }
    smoke(x, y, count, color, size) {
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(10, 60);
        this.spawn({ x: x + U.rand(-8, 8), y: y + U.rand(-8, 8), vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.7, 1.4), size: U.rand(4, 9) * (size || 1), size2: U.rand(16, 28) * (size || 1), color: color || 'rgba(70,66,60,0.5)', type: 'smoke', drag: 1.5 });
      }
    }
    dust(x, y, count, radius) {
      radius = radius || 30;
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(0.3, 1) * radius * 2.5;
        this.spawn({ x: x + Math.cos(a) * radius * 0.3, y: y + Math.sin(a) * radius * 0.3, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.5, 1.0), size: U.rand(4, 8), size2: U.rand(12, 22), color: 'rgba(120,108,88,0.38)', type: 'smoke', drag: 3 });
      }
    }
    gibs(x, y, color, count, bloodColor) {
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(60, 230);
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.9, 1.5), size: U.rand(2.5, 5.5), color, type: 'chunk', drag: 2.5, z: 4, vz: U.rand(140, 300), vr: U.rand(-12, 12), decal: { r: U.rand(3, 6), c: bloodColor || color } });
      }
    }
    debris(x, y, count, colors) {
      for (let k = 0, n = this.n(count); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(80, 300);
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.7, 1.3), size: U.rand(3, 7), color: U.pick(colors), type: 'debris', drag: 2.5, z: 6, vz: U.rand(150, 380), vr: U.rand(-14, 14) });
      }
    }
    flame(x, y) { this.spawn({ x, y, vx: U.rand(-15, 15), vy: U.rand(-40, -10), life: U.rand(0.3, 0.5), size: U.rand(5, 9), size2: 2, type: 'flame', add: true, drag: 1 }); }
    explosion(x, y, r) {
      this.spawn({ x, y, life: 0.45, size: r * 1.9, size2: r * 1.2, color: '#ffb347', type: 'glow', add: true });
      this.spawn({ x, y, life: 0.18, size: r * 0.9, size2: r * 0.5, color: '#ffffff', type: 'glow', add: true });
      this.ring(x, y, r * 0.25, r * 1.15, '#ffd9a0', 0.38, 7);
      for (let k = 0, n = this.n(26); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(0.2, 1) * r * 4.2;
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.3, 0.65), size: U.rand(7, 14), size2: 2, type: 'flame', add: true, drag: 4.5 });
      }
      for (let k = 0, n = this.n(16); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(0.2, 1) * r * 1.6;
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.9, 1.6), size: U.rand(8, 14), size2: r * U.rand(0.35, 0.6), color: 'rgba(38,35,32,0.55)', type: 'smoke', drag: 2.2 });
      }
      this.sparks(x, y, 0, 16, '#ffd27a', Math.PI, r * 6);
      this.debris(x, y, 8, ['#3a3631', '#544f47', '#2a2724']);
    }
    smallExplosion(x, y, r) {
      this.spawn({ x, y, life: 0.25, size: r * 1.6, size2: r, color: '#e879f9', type: 'glow', add: true });
      this.ring(x, y, r * 0.2, r, '#f0b0ff', 0.25, 4);
      for (let k = 0, n = this.n(8); k < n; k++) {
        const a = Math.random() * TAU, s = U.rand(0.3, 1) * r * 4;
        this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.2, 0.4), size: U.rand(5, 9), size2: 2, type: 'flame', add: true, drag: 5 });
      }
    }
  }

  MS.Particles = Particles;
})(window.MS);
