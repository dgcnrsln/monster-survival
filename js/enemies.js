/* Monster Survival — canavarlar ve yapay zeka davranışları */
(function (MS) {
  'use strict';
  const U = MS.U;
  const SEP = [];

  class Enemy {
    constructor(world, type, x, y) {
      const def = MS.ENEMIES[type];
      const P = MS.levelParams(world.demo ? 3 : world.level);
      this.type = type; this.def = def; this.pal = def.pal;
      this.x = x; this.y = y; this.r = def.r;
      this.maxHp = def.hp * P.hpMul; this.hp = this.maxHp;
      this.speed = def.speed * P.spdMul * U.rand(0.9, 1.1);
      this.dmgMul = P.dmgMul; this.dmg = (def.dmg || 0) * P.dmgMul;
      this.armor = def.armor || 0; this.flying = !!def.flying; this.mass = def.mass || 1;
      this.angle = Math.atan2(world.player.y - y, world.player.x - x);
      this.anim = Math.random() * 10; this.seed = Math.random() * 10;
      this.hitFlash = 0; this.atkCd = U.rand(0.4, 0.9); this.atkAnim = 0; this.kx = 0; this.ky = 0;
      this.state = 'move'; this.stateT = 0; this.spawnT = 0.35; this.scale = 0;
      this.alive = true; this.dying = 0; this.maxDying = 0.28; this.isBoss = false; this.invuln = false;
      this.burn = 0; this.burnDmg = 0; this.burnTick = 0;
      this.fuse = 0; this.charge = 0; this.spitAnim = 0; this.rangedCd = U.rand(1, 2.5); this.strafe = 0;
      this.detourT = 0; this.detourDir = 1; this.stuckT = 0; this.dvx = 0; this.dvy = 0;
      this.z = this.flying ? 22 : 0;
    }

    update(dt, w) {
      if (this.dying > 0) { this.dying -= dt; if (this.dying <= 0) this.alive = false; return; }
      if (this.hitFlash > 0) this.hitFlash -= dt;
      this.atkCd -= dt;
      if (this.atkAnim > 0) this.atkAnim = Math.max(0, this.atkAnim - dt * 4);
      if (this.spawnT > 0) { this.spawnT -= dt; this.scale = U.clamp(1 - this.spawnT / 0.35, 0, 1); } else this.scale = 1;
      if (this.burn > 0) {
        this.burn -= dt; this.burnTick -= dt;
        if (this.burnTick <= 0) {
          this.burnTick = 0.25;
          w.particles.flame(this.x + U.rand(-6, 6), this.y - this.z + U.rand(-6, 6));
          w.damageEnemy(this, this.burnDmg || 3, { burn: true });
          if (this.dying > 0) return;
        }
      }
      const p = w.player;
      const dx = p.x - this.x, dy = p.y - this.y;
      const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
      let mx = nx, my = ny, spd = this.speed, face = true, lookAtPlayer = false;
      const t = w.animT;

      switch (this.type) {
        case 'runner': {
          const wob = Math.sin(t * 6 + this.seed) * 0.35;
          mx = nx - ny * wob; my = ny + nx * wob;
          break;
        }
        case 'flyer': {
          if (this.state === 'dive') {
            this.stateT -= dt; mx = this.dvx; my = this.dvy; spd = this.speed * 2.7;
            if (this.stateT <= 0) { this.state = 'move'; this.atkCd = 1.3; }
          } else {
            const wv = Math.sin(t * 2.5 + this.seed) * 0.7;
            mx = nx - ny * wv; my = ny + nx * wv;
            if (dist < 190 && this.atkCd <= 0 && p.alive) {
              this.state = 'dive'; this.stateT = 0.45; this.dvx = nx; this.dvy = ny;
              MS.Audio.play('flyerDive');
            }
          }
          this.z = 22 + Math.sin(t * 3 + this.seed) * 4 - (this.state === 'dive' ? 8 : 0);
          break;
        }
        case 'bomber': {
          if (this.fuse > 0) {
            this.fuse -= dt; spd *= 0.25;
            if (this.fuse <= 0) { w.killEnemy(this, { self: true }); return; }
          } else if (dist < this.r + p.r + 34 && p.alive) {
            this.fuse = 0.55; MS.Audio.play('fuse');
          }
          break;
        }
        case 'spitter': {
          const R = this.def.ranged;
          lookAtPlayer = dist < 460;
          if (this.charge > 0) {
            this.charge += dt / 0.45; spd = 0;
            if (this.charge >= 1) { this.charge = 0; this.spitAnim = 0.25; this.spit(w, nx, ny, dist); }
          } else {
            if (dist < 220) { mx = -nx; my = -ny; }
            else if (dist < 360) {
              if (!this.strafe) this.strafe = Math.random() < 0.5 ? -1 : 1;
              mx = -ny * this.strafe; my = nx * this.strafe; spd *= 0.6;
            }
            this.rangedCd -= dt;
            if (this.rangedCd <= 0 && dist < R.range && p.alive && !w.map.segmentHit(this.x, this.y, p.x, p.y)) {
              this.charge = 0.001; this.rangedCd = R.cd * U.rand(0.8, 1.25);
            }
          }
          if (this.spitAnim > 0) this.spitAnim -= dt;
          break;
        }
        case 'leaper': {
          if (this.state === 'crouch') {
            this.stateT -= dt; spd = 0; lookAtPlayer = true;
            if (this.stateT <= 0) {
              this.state = 'leap'; this.stateT = 0.34; this.dvx = nx; this.dvy = ny;
              MS.Audio.play('leap');
            }
          } else if (this.state === 'leap') {
            this.stateT -= dt; mx = this.dvx; my = this.dvy; spd = 760; face = false;
            this.angle = Math.atan2(my, mx);
            if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.45; }
          } else if (this.state === 'recover') {
            this.stateT -= dt; spd *= 0.3;
            if (this.stateT <= 0) { this.state = 'move'; this.atkCd = 1.8; }
          } else if (dist < 270 && dist > 80 && this.atkCd <= 0 && p.alive) {
            this.state = 'crouch'; this.stateT = 0.5;
          }
          break;
        }
      }

      if (this.detourT > 0) {
        this.detourT -= dt;
        const a = this.detourDir * 1.15, c = Math.cos(a), s = Math.sin(a);
        const rx = mx * c - my * s, ry = mx * s + my * c; mx = rx; my = ry;
      }
      const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      if (this.spawnT > 0) spd *= 0.3;
      const ox = this.x, oy = this.y;
      const kd = Math.exp(-7 * dt); this.kx *= kd; this.ky *= kd;
      this.x += (mx * spd + this.kx) * dt;
      this.y += (my * spd + this.ky) * dt;

      // Sürü ayrışması
      const nb = w.grid.query(this.x, this.y, this.r + 30, SEP);
      for (let i = 0; i < nb.length; i++) {
        const o = nb[i];
        if (o === this || o.flying !== this.flying || o.dying > 0) continue;
        const ddx = this.x - o.x, ddy = this.y - o.y, min = this.r + o.r, d2 = ddx * ddx + ddy * ddy;
        if (d2 < min * min && d2 > 1e-4) {
          const d = Math.sqrt(d2), push = (min - d) * (o.mass / (o.mass + this.mass));
          this.x += ddx / d * push * 0.5; this.y += ddy / d * push * 0.5;
        }
      }
      if (!this.flying) w.map.collideCircle(this);
      else { this.x = U.clamp(this.x, this.r, w.w - this.r); this.y = U.clamp(this.y, this.r, w.h - this.r); }

      // Takılma tespiti → geçici sapma
      const moved = Math.hypot(this.x - ox, this.y - oy), exp = spd * dt;
      if (!this.flying && exp > 0.5 && moved < exp * 0.3 && this.detourT <= 0) {
        this.stuckT += dt;
        if (this.stuckT > 0.3) { this.detourT = U.rand(0.5, 1.0); this.detourDir = Math.random() < 0.5 ? -1 : 1; this.stuckT = 0; }
      } else this.stuckT = Math.max(0, this.stuckT - dt);
      this.anim += moved * 0.2 + dt * 0.5;
      if (face) {
        const ta = lookAtPlayer ? Math.atan2(dy, dx) : Math.atan2(my, mx);
        this.angle = U.turnTowards(this.angle, ta, dt * 9);
      }

      // Yakın dövüş saldırısı
      if (p.alive && !this.def.explode && this.dmg > 0 && this.atkCd <= 0 && this.spawnT <= 0 &&
          dist < this.r + p.r + 6 && this.state !== 'crouch') {
        this.atkCd = this.def.atkRate; this.atkAnim = 1;
        const bonus = this.state === 'leap' ? 1.3 : 1;
        if (w.hurtPlayer(this.dmg * bonus, this.x, this.y)) MS.Audio.play('bite');
        if (this.type === 'flyer' && this.state === 'dive') { this.state = 'move'; this.atkCd = 1.3; }
      }
    }

    spit(w, nx, ny, dist) {
      const R = this.def.ranged, p = w.player;
      const lead = dist / R.speed * 0.5;
      const tx = p.x + p.vx * lead, ty = p.y + p.vy * lead;
      const a = Math.atan2(ty - this.y, tx - this.x);
      w.spawnEnemyBullet({
        x: this.x + Math.cos(a) * 18, y: this.y + Math.sin(a) * 18,
        vx: Math.cos(a) * R.speed, vy: Math.sin(a) * R.speed,
        r: 7, dmg: R.dmg * this.dmgMul, life: 2.2, color: '#b6ff3b', kind: 'acid',
      });
      MS.Audio.play('spit');
    }
  }

  MS.Enemy = Enemy;
})(window.MS);
