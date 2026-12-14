/* Monster Survival — oyun dünyası: seviye akışı, spawn, savaş, droplar, kamera, render */
(function (MS) {
  'use strict';
  const U = MS.U, TAU = U.TAU;
  const BUF = [];

  /* Ekran-boyutlu önbellekli katmanlar (karanlık ve hasar vinyeti) */
  const Overlay = {
    key: '', dark: null, red: null,
    get(vw, vh) {
      const key = vw + 'x' + vh;
      if (key === this.key) return this;
      this.key = key;
      // karanlık: 2x büyütülerek çizilir, oyuncuyu ortalar
      const c = U.makeCanvas(vw, vh), g = c.getContext('2d');
      const R = Math.max(vw, vh) * 0.5;
      const gr = g.createRadialGradient(vw / 2, vh / 2, R * 0.2, vw / 2, vh / 2, R * 0.66);
      gr.addColorStop(0, 'rgba(4,6,10,0.06)'); gr.addColorStop(0.5, 'rgba(4,6,10,0.36)'); gr.addColorStop(1, 'rgba(2,3,6,0.8)');
      g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
      this.dark = c;
      const r = U.makeCanvas(vw / 2, vh / 2), rg = r.getContext('2d');
      const g2 = rg.createRadialGradient(vw / 4, vh / 4, Math.min(vw, vh) * 0.15, vw / 4, vh / 4, Math.max(vw, vh) * 0.32);
      g2.addColorStop(0, 'rgba(160,0,0,0)'); g2.addColorStop(1, 'rgba(190,0,0,0.85)');
      rg.fillStyle = g2; rg.fillRect(0, 0, vw / 2, vh / 2);
      this.red = r;
      return this;
    },
  };

  class World {
    constructor(opts) {
      opts = opts || {};
      const C = MS.CFG;
      this.demo = !!opts.demo;
      this.w = C.WORLD_W; this.h = C.WORLD_H;
      this.map = new MS.GameMap(this.w, this.h);
      this.particles = new MS.Particles(MS.settings.fx === 'low' ? 900 : 2000);
      this.grid = new MS.SpatialGrid(this.w, this.h, 96);
      this.player = new MS.Player(this, this.w / 2, this.h / 2);
      this.enemies = []; this.bosses = []; this.bullets = []; this.ebullets = []; this.drops = [];
      this.hazards = []; this.beams = []; this.delayed = [];
      this.cam = { x: this.w / 2, y: this.h / 2, zoom: 1, trauma: 0, ox: 0, oy: 0, kx: 0, ky: 0, vw: 1280, vh: 720 };
      this.view = { x0: 0, y0: 0, x1: 0, y1: 0 };
      this.time = 0; this.animT = 0; this.realTime = 0;
      this.level = 1; this.levelTime = 0; this.levelDur = C.LEVEL.firstDuration;
      this.spawnT = 1.6; this.dropT = 4; this.hordeT = U.rand(40, 55); this.growlT = 2;
      this.score = 0; this.kills = 0; this.bossKills = 0; this.combo = 0; this.comboT = 0; this.scoreAcc = 0;
      this.stats = { shots: 0, hits: 0, maxCombo: 0, damageTaken: 0, drops: 0 };
      this.timeScale = 1; this.slowT = 0; this.slowTarget = 1;
      this.hurtFlash = 0; this.whiteFlash = 0;
      this.bossTimer = -1; this.over = false; this.deathT = 0;
      this._sw = { x: 0, y: 0 };
      if (this.demo) { this.level = 3; this.spawnT = 0.2; }
      else this.startLevel(1);
    }

    ui(method, a, b, c, d) { if (!this.demo && MS.HUD[method]) MS.HUD[method](a, b, c, d); }
    delay(t, fn) { this.delayed.push({ t, fn }); }
    addShake(a) { this.cam.trauma = Math.min(1, this.cam.trauma + a); }
    maxAliveNow() { return this.demo ? 22 : MS.levelParams(this.level).maxAlive; }
    screenToWorld(sx, sy) {
      const c = this.cam;
      this._sw.x = (sx - c.vw / 2) / c.zoom + c.x + c.ox;
      this._sw.y = (sy - c.vh / 2) / c.zoom + c.y + c.oy;
      return this._sw;
    }

    /* ======================= SEVİYE AKIŞI ======================= */
    startLevel(L) {
      const C = MS.CFG.LEVEL, p = this.player;
      this.level = L; this.levelTime = 0;
      this.levelDur = Math.min(C.maxDuration, C.firstDuration + C.step * (L - 1));
      this.bossTimer = C.bossDelay;
      const info = MS.bossInfo(L);
      if (L > 1) {
        MS.Audio.play('levelUp');
        p.hp = Math.min(p.maxHp, p.hp + 15);
        this.particles.ring(p.x, p.y, 10, 140, '#f2b233', 0.7, 6);
      }
      this.ui('announce', 'SEVİYE ' + L, MS.UNLOCK_TEXT[L] || 'Sürüler güçleniyor — dayan!', '#f2b233', 2.6);
      this.delay(0.7, () => { if (this.over) return; this.ui('bossWarning', info.name, info.title); MS.Audio.play('bossWarning'); });
    }

    updateProgress(dt) {
      this.levelTime += dt;
      this.scoreAcc += dt;
      while (this.scoreAcc >= 1) { this.scoreAcc -= 1; this.score += MS.CFG.TIME_SCORE * this.level; }
      if (this.bossTimer > 0) { this.bossTimer -= dt; if (this.bossTimer <= 0) this.spawnBoss(); }
      if (this.levelTime >= this.levelDur) this.startLevel(this.level + 1);
      if (this.level >= 2) { this.hordeT -= dt; if (this.hordeT <= 0) { this.hordeT = U.rand(42, 62); this.startHorde(); } }
      this.dropT -= dt;
      if (this.dropT <= 0) { this.dropT = U.rand(6.5, 10.5); this.spawnRandomDrop(); }
      this.growlT -= dt;
      if (this.growlT <= 0) { this.growlT = U.rand(1.4, 3.2); if (this.enemies.length) MS.Audio.play('growl'); }
    }

    updateSpawner(dt) {
      const P = MS.levelParams(this.level, this.demo ? 0.3 : this.levelTime / this.levelDur);
      const maxAlive = this.maxAliveNow();
      this.spawnT -= dt;
      if (this.spawnT > 0) return;
      let iv = this.demo ? 0.9 : P.interval;
      if (this.bosses.length) iv *= 1.6;
      this.spawnT = iv * U.rand(0.75, 1.25);
      if (this.enemies.length >= maxAlive) return;
      const pos = this.findSpawnPos();
      if (!pos) return;
      const n = this.demo ? 1 : U.randInt(1, P.group);
      const weights = MS.enemyWeights(this.level);
      for (let i = 0; i < n && this.enemies.length < maxAlive; i++) {
        const type = U.weighted(weights), def = MS.ENEMIES[type];
        const x = U.clamp(pos.x + U.rand(-50, 50), 40, this.w - 40), y = U.clamp(pos.y + U.rand(-50, 50), 40, this.h - 40);
        if (def.flying || this.map.isFree(x, y, def.r)) this.spawnEnemy(type, x, y);
      }
    }
    findSpawnPos(fixedAngle) {
      const c = this.cam, p = this.player;
      const hw = c.vw / 2 / c.zoom, hh = c.vh / 2 / c.zoom, R = Math.hypot(hw, hh);
      for (let k = 0; k < 24; k++) {
        const a = fixedAngle !== undefined ? fixedAngle + U.rand(-0.5, 0.5) : Math.random() * TAU;
        const d = R + U.rand(60, 320);
        const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (x < 60 || y < 60 || x > this.w - 60 || y > this.h - 60) continue;
        if (!this.map.isFree(x, y, 30)) continue;
        return { x, y };
      }
      for (let k = 0; k < 20; k++) {
        const x = U.rand(80, this.w - 80), y = U.rand(80, this.h - 80);
        if (U.dist2(x, y, p.x, p.y) > R * R && this.map.isFree(x, y, 30)) return { x, y };
      }
      return null;
    }
    spawnEnemy(type, x, y) { const e = new MS.Enemy(this, type, x, y); this.enemies.push(e); return e; }

    startHorde() {
      const a = Math.random() * TAU, count = 8 + this.level * 2;
      this.ui('announce', 'SÜRÜ YAKLAŞIYOR!', 'Bir yönden yoğun saldırı', '#ff6a3d', 1.8);
      MS.Audio.play('horde');
      for (let i = 0; i < count; i++) {
        this.delay(i * 0.09, () => {
          if (this.over || this.enemies.length > this.maxAliveNow() * 1.3) return;
          const pos = this.findSpawnPos(a);
          if (!pos) return;
          const type = Math.random() < 0.7 ? 'runner' : (this.level >= 4 && Math.random() < 0.5 ? 'leaper' : 'walker');
          this.spawnEnemy(type, pos.x, pos.y);
        });
      }
    }

    spawnBoss() {
      const p = this.player;
      let x = p.x, y = p.y;
      for (let k = 0; k < 30; k++) {
        const a = Math.random() * TAU, d = U.rand(430, 560);
        x = U.clamp(p.x + Math.cos(a) * d, 160, this.w - 160); y = U.clamp(p.y + Math.sin(a) * d, 160, this.h - 160);
        if (U.dist(x, y, p.x, p.y) > 360) break;
      }
      const b = new MS.Boss(this, this.level, x, y);
      this.bosses.push(b);
      this.map.destroyInCircle(x, y, b.r + 24, o => this.onObstacleDestroyed(o, true));
      MS.Audio.play('bossRoar');
      this.addShake(0.9);
      this.particles.ring(x, y, 10, b.r * 3, '#ff3b30', 0.8, 10);
      this.particles.ring(x, y, 10, b.r * 2, '#ffb0a0', 0.6, 5);
      this.particles.dust(x, y, 40, b.r);
      this.particles.debris(x, y, 18, ['#3a3631', '#544f47', '#5d4a3a']);
      this.particles.decal(x, y, b.r * 1.2, null, 'scorch');
      this.ui('bossSpawned', b);
      MS.Audio.setMode('boss');
    }
    finishBoss(b) {
      const P = this.particles;
      P.explosion(b.x, b.y, b.r * 2);
      P.gibs(b.x, b.y, b.pal.blood, 26, b.pal.blood);
      P.blood(b.x, b.y, 0, 40, b.pal.blood, 420);
      P.blood(b.x, b.y, Math.PI, 40, b.pal.blood, 420);
      for (let k = 0; k < 6; k++) P.decal(b.x + U.rand(-b.r, b.r), b.y + U.rand(-b.r, b.r), U.rand(20, 40), b.pal.blood, 'blood');
      P.decal(b.x, b.y, b.r * 1.6, null, 'scorch');
      P.ring(b.x, b.y, 20, b.r * 4, '#ffffff', 0.7, 12);
      MS.Audio.play('explosion');
      this.whiteFlash = 0.8; this.addShake(1);
      const rewards = ['weapon', 'health', 'ammo', U.pick(MS.POWERUPS), U.pick(MS.POWERUPS)];
      rewards.forEach((type, i) => {
        const a = i / rewards.length * TAU, d = i === 0 ? 0 : 70;
        const x = U.clamp(b.x + Math.cos(a) * d, 60, this.w - 60), y = U.clamp(b.y + Math.sin(a) * d, 60, this.h - 60);
        this.spawnDrop(type, x, y, false, 22);
      });
      if (this.bosses.filter(o => o !== b && o.dying <= 0).length === 0) MS.Audio.setMode('game');
    }

    /* ======================= ANA GÜNCELLEME ======================= */
    update(dt) {
      this.realTime += dt;
      if (this.slowT > 0) { this.slowT -= dt; this.timeScale = U.lerp(this.timeScale, this.slowTarget, Math.min(1, dt * 10)); }
      else this.timeScale = U.lerp(this.timeScale, 1, Math.min(1, dt * 3));
      const sdt = dt * this.timeScale;
      this.animT += sdt;
      this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.6);
      this.whiteFlash = Math.max(0, this.whiteFlash - dt * 2.5);

      for (let i = this.delayed.length - 1; i >= 0; i--) {
        const d = this.delayed[i];
        d.t -= sdt;
        if (d.t <= 0) { this.delayed.splice(i, 1); d.fn(); }
      }
      if (!this.over) {
        this.time += sdt;
        if (!this.demo) this.updateProgress(sdt);
        this.updateSpawner(sdt);
      } else this.deathT += dt;

      this.player.update(sdt);

      this.grid.clear();
      for (let i = 0; i < this.enemies.length; i++) if (this.enemies[i].dying <= 0) this.grid.insert(this.enemies[i]);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.update(sdt, this);
        if (!e.alive) { this.enemies[i] = this.enemies[this.enemies.length - 1]; this.enemies.pop(); }
      }
      for (let i = this.bosses.length - 1; i >= 0; i--) {
        const b = this.bosses[i];
        if (b.dying > 0) {
          b.dying -= sdt; b.anim += sdt; b.deathFx -= sdt;
          if (b.deathFx <= 0) {
            b.deathFx = 0.13;
            const a = Math.random() * TAU, rr = U.rand(0, b.r), x = b.x + Math.cos(a) * rr, y = b.y + Math.sin(a) * rr;
            this.particles.explosion(x, y, U.rand(30, 55));
            this.particles.blood(x, y, a, 12, b.pal.blood, 300);
            MS.Audio.play('explosionSmall'); this.addShake(0.22);
          }
          if (b.dying <= 0) { this.bosses.splice(i, 1); this.finishBoss(b); }
          continue;
        }
        b.update(sdt);
      }
      this.updateBullets(sdt);
      this.updateEnemyBullets(sdt);
      this.updateHazards(sdt);
      this.updateDrops(sdt);
      for (let i = this.beams.length - 1; i >= 0; i--) { this.beams[i].t -= dt; if (this.beams[i].t <= 0) this.beams.splice(i, 1); }
      for (const o of this.map.obstacles) if (o.flash > 0) o.flash -= dt;
      this.particles.update(sdt);
      if (this.comboT > 0) { this.comboT -= sdt; if (this.comboT <= 0) this.combo = 0; }
      this.updateCamera(dt);
    }

    /* ======================= SAVAŞ ======================= */
    addScore(n, x, y, big) {
      if (this.demo) return;
      this.score += n;
      this.particles.text(x, y, '+' + U.fmtNum(n), big ? '#ffd23b' : '#ffffff', big ? 30 : 12);
    }
    damageEnemy(e, dmg, o) {
      o = o || {};
      if (!e.alive || e.dying > 0 || e.invuln) return false;
      let d = dmg;
      if (e.armor && !o.explosive && !o.burn) d *= 1 - e.armor;
      e.hp -= d;
      if (e.isBoss) {
        if (this.realTime - e.lastFlash > 0.14) { e.hitFlash = 0.05; e.lastFlash = this.realTime; }
      } else {
        e.hitFlash = 0.07;
        if (o.kx) { e.kx += o.kx / e.mass; e.ky += o.ky / e.mass; }
      }
      if (e.hp <= 0) this.killEnemy(e, o);
      return true;
    }
    killEnemy(e, o) {
      o = o || {};
      if (e.dying > 0 || !e.alive) return;
      if (e.isBoss) {
        e.dying = 2.4; e.deathFx = 0; e.atk = null; e.wind = 0;
        this.bossKills++; this.kills++;
        const pts = 1000 * this.level;
        this.addScore(pts, e.x, e.y - e.r - 10, true);
        this.slowT = 1.1; this.slowTarget = 0.3;
        MS.Audio.play('bossDeath');
        this.ui('announce', 'BOSS YOK EDİLDİ!', '+' + U.fmtNum(pts) + ' PUAN · ÖDÜLLER DÜŞTÜ', '#ffd23b', 2.8);
        return;
      }
      const d = e.def;
      e.dying = e.maxDying;
      if (!o.self) {
        this.kills++; this.combo++; this.comboT = MS.CFG.COMBO_WINDOW;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
        const mult = 1 + Math.min(this.combo, 40) * 0.025;
        this.addScore(Math.round(d.score * (1 + 0.1 * (this.level - 1)) * mult), e.x, e.y - e.r - 6);
      }
      const ang = o.ang !== undefined ? o.ang : Math.random() * TAU;
      this.particles.blood(e.x, e.y - e.z, ang, 10 + e.r * 0.6, e.pal.blood, 230);
      this.particles.gibs(e.x, e.y - e.z, e.pal.skin || e.pal.body, 3 + (e.r / 7 | 0), e.pal.blood);
      this.particles.decal(e.x, e.y, e.r * 0.85, e.pal.blood, 'blood');
      MS.Audio.play('enemyDie');
      if (d.split) {
        for (let k = 0; k < 3; k++) {
          const a = k / 3 * TAU + Math.random();
          const m = this.spawnEnemy(d.split, e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12);
          m.kx = Math.cos(a) * 280; m.ky = Math.sin(a) * 280; m.spawnT = 0; m.scale = 1;
        }
      }
      if (d.explode) {
        const ex = e.x, ey = e.y, dm = d.explode.dmg * e.dmgMul;
        this.delay(0.04, () => this.explode(ex, ey, d.explode.r, dm, { hurtsPlayer: true, enemyDmg: 70 }));
      }
      if (!this.demo && !o.self && Math.random() < (d.dropChance || 0.045)) this.spawnDrop(this.pickDropType(true), e.x, e.y);
    }
    hurtPlayer(dmg, sx, sy) {
      const p = this.player;
      if (this.demo || !p.alive || this.over) return false;
      if (p.dashT > 0 || p.iframe > 0) return false;
      if (p.pw.shield > 0) {
        MS.Audio.play('shieldHit');
        this.particles.ring(p.x, p.y, 20, 34, '#9cc8ff', 0.25, 3);
        return false;
      }
      p.hp -= dmg; p.iframe = 0.12; p.hurtT = 0.25;
      this.stats.damageTaken += dmg;
      this.hurtFlash = Math.min(1, this.hurtFlash + 0.3 + dmg / 60);
      this.addShake(0.16 + dmg / 90);
      const a = sx !== undefined ? Math.atan2(p.y - sy, p.x - sx) : Math.random() * TAU;
      this.particles.blood(p.x, p.y, a, 8, '#8a0f0f', 200);
      if (sx !== undefined) { p.vx += Math.cos(a) * 160; p.vy += Math.sin(a) * 160; }
      MS.Audio.play('playerHurt');
      if (p.hp <= 0) { p.hp = 0; this.playerDie(); }
      return true;
    }
    playerDie() {
      const p = this.player;
      p.alive = false; this.over = true; this.deathT = 0;
      this.slowT = 1.6; this.slowTarget = 0.25;
      this.particles.blood(p.x, p.y, 0, 30, '#8a0f0f', 320);
      this.particles.blood(p.x, p.y, Math.PI, 30, '#8a0f0f', 320);
      this.particles.gibs(p.x, p.y, '#4f5d37', 8, '#8a0f0f');
      this.particles.decal(p.x, p.y, 26, '#6d0c0c', 'blood');
      this.addShake(0.8); this.hurtFlash = 1;
      MS.Audio.play('explosionSmall');
      MS.HUD.hideBoss && MS.HUD.hideBoss();
    }

    explode(x, y, r, dmg, o) {
      o = o || {};
      const P = this.particles, p = this.player;
      if (o.small) { P.smallExplosion(x, y, r); MS.Audio.play('explosionSmall'); }
      else { P.explosion(x, y, r); MS.Audio.play('explosion'); P.decal(x, y, r * 0.75, null, 'scorch'); }
      const pd = U.dist(x, y, p.x, p.y);
      this.addShake((o.small ? 0.1 : 0.55) * U.clamp(1 - pd / 900, 0.15, 1));
      if (o.hurtsEnemies !== false) {
        const list = this.grid.query(x, y, r + 40, []);
        for (const e of list) {
          if (e.dying > 0 || !e.alive) continue;
          const d = U.dist(x, y, e.x, e.y);
          if (d < r + e.r) {
            const f = 1 - 0.5 * U.clamp(d / r, 0, 1), a = Math.atan2(e.y - y, e.x - x);
            this.damageEnemy(e, (o.enemyDmg || dmg) * f, { explosive: true, kx: Math.cos(a) * 380, ky: Math.sin(a) * 380, ang: a });
          }
        }
        for (const b of this.bosses) {
          if (b.dying > 0 || b.invuln) continue;
          if (U.dist(x, y, b.x, b.y) < r + b.r) this.damageEnemy(b, (o.enemyDmg || dmg) * 0.8, { explosive: true });
        }
        const obs = this.map.query(x, y, r).slice();
        for (const ob of obs) {
          if (ob.explosive && ob.alive && !ob.armed && U.dist(x, y, ob.cx, ob.cy) < r + ob.r) {
            ob.armed = true;
            this.delay(U.rand(0.08, 0.2), () => this.detonateBarrel(ob));
          }
        }
      }
      if (o.hurtsPlayer && p.alive && pd < r + p.r) {
        const f = 1 - 0.5 * U.clamp(pd / r, 0, 1);
        this.hurtPlayer((o.playerDmg || dmg) * f, x, y);
      }
    }
    detonateBarrel(ob) {
      if (!ob.alive) return;
      this.map.remove(ob);
      this.particles.debris(ob.cx, ob.cy, 10, ['#a3241b', '#5a1a14', '#2a2a2a']);
      this.explode(ob.cx, ob.cy, 135, 85, { hurtsPlayer: true, playerDmg: 30 });
    }
    damageBarrel(ob, dmg) {
      if (!ob.explosive || !ob.alive) return;
      ob.hp -= dmg; ob.flash = 0.08;
      if (ob.hp <= 0 && !ob.armed) { ob.armed = true; this.detonateBarrel(ob); }
    }
    onObstacleDestroyed(o) {
      const cols = o.kind === 'crate' ? ['#7a5a30', '#5a4020'] : o.kind === 'sandbag' ? ['#857552', '#5e5136'] : o.kind === 'vehicle' ? ['#3a3530', '#4b5233', '#1a1a1a'] : ['#5f5d56', '#45433d', '#7a7870'];
      this.particles.debris(o.cx, o.cy, 12, cols);
      this.particles.dust(o.cx, o.cy, 8, Math.max(o.w, o.h) * 0.5);
      MS.Audio.play('crash');
      if (o.explosive && !o.armed) {
        o.armed = true;
        this.delay(0.1, () => this.explode(o.cx, o.cy, 135, 85, { hurtsPlayer: true, playerDmg: 30 }));
      }
    }

    /* ---------- oyuncu mermileri ---------- */
    spawnBullet(o) {
      const hit = this.map.segmentHit(o.px, o.py, o.x, o.y);
      if (hit) {
        const t = hit.t, ob = hit.o;
        this.bulletImpact(o, o.px + (o.x - o.px) * t, o.py + (o.y - o.py) * t, ob);
        return;
      }
      o.t = 0; o.hits = null; o.px = o.x; o.py = o.y;
      o.r = o.kind === 'rocket' ? 6 : o.kind === 'flame' ? 10 : 3;
      this.bullets.push(o);
    }
    fireBeam(x, y, a, def, mul) {
      const ex = x + Math.cos(a) * def.range, ey = y + Math.sin(a) * def.range;
      const oh = this.map.segmentHit(x, y, ex, ey);
      const t = oh ? oh.t : 1, ob = oh ? oh.o : null;
      const x2 = x + (ex - x) * t, y2 = y + (ey - y) * t;
      let hitAny = false;
      const check = (e, rr) => {
        if (e.dying > 0 || e.invuln || !e.alive) return;
        if (U.pointSegDist2(e.x, e.y, x, y, x2, y2) < (rr + 6) * (rr + 6)) {
          hitAny = true;
          this.damageEnemy(e, def.dmg * mul, { kx: Math.cos(a) * 30, ky: Math.sin(a) * 30 });
          if (Math.random() < 0.35) this.particles.sparks(e.x, e.y, a + Math.PI, 2, def.color, 1, 200);
        }
      };
      for (let i = 0; i < this.enemies.length; i++) check(this.enemies[i], this.enemies[i].r);
      for (let i = 0; i < this.bosses.length; i++) check(this.bosses[i], this.bosses[i].r * 0.9);
      if (hitAny && !this.demo) this.stats.hits++;
      if (ob) this.damageBarrel(ob, def.dmg * mul);
      this.beams.push({ x1: x, y1: y, x2, y2, t: 0.06, color: def.color });
      this.particles.sparks(x2, y2, a + Math.PI, 2, def.color, 1.2, 250);
      this.particles.glow(x2, y2, 18, def.color, 0.08);
    }
    updateBullets(dt) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.t += dt;
        b.px = b.x; b.py = b.y;
        if (b.kind === 'flame') { const dr = Math.exp(-2.4 * dt); b.vx *= dr; b.vy *= dr; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        let remove = b.t >= b.life;
        if (b.kind === 'rocket') {
          this.particles.spawn({ x: b.px, y: b.py, vx: U.rand(-20, 20), vy: U.rand(-20, 20), life: 0.6, size: 4, size2: 12, color: 'rgba(150,150,145,0.32)', type: 'smoke', drag: 2 });
          if (remove) { this.explode(b.x, b.y, b.splash, b.dmg, { hurtsPlayer: false }); }
        }
        if (!remove) {
          const oh = this.map.segmentHit(b.px, b.py, b.x, b.y);
          const obsT = oh ? oh.t : 2, obs = oh ? oh.o : null;
          let bestT = 2, bestE = null;
          const mx = (b.px + b.x) / 2, my = (b.py + b.y) / 2, half = Math.hypot(b.x - b.px, b.y - b.py) / 2;
          const list = this.grid.query(mx, my, half + 40, BUF);
          for (let k = 0; k < list.length; k++) {
            const e = list[k];
            if (e.dying > 0 || (b.hits && b.hits.includes(e))) continue;
            const t = U.segCircle(b.px, b.py, b.x, b.y, e.x, e.y, e.r + b.r);
            if (t >= 0 && t < bestT) { bestT = t; bestE = e; }
          }
          for (let k = 0; k < this.bosses.length; k++) {
            const e = this.bosses[k];
            if (e.dying > 0 || e.invuln || (b.hits && b.hits.includes(e))) continue;
            const t = U.segCircle(b.px, b.py, b.x, b.y, e.x, e.y, e.r * 0.9 + b.r);
            if (t >= 0 && t < bestT) { bestT = t; bestE = e; }
          }
          if (bestE && bestT <= obsT) {
            const hx = b.px + (b.x - b.px) * bestT, hy = b.py + (b.y - b.py) * bestT;
            this.bulletHitEnemy(b, bestE, hx, hy);
            if (b.kind === 'rocket' || b.pierce <= 0) remove = true;
            else { b.pierce--; (b.hits || (b.hits = [])).push(bestE); }
          } else if (obs) {
            const hx = b.px + (b.x - b.px) * obsT, hy = b.py + (b.y - b.py) * obsT;
            this.bulletImpact(b, hx, hy, obs);
            remove = true;
          } else if (b.x < 0 || b.y < 0 || b.x > this.w || b.y > this.h) remove = true;
        }
        if (remove) { this.bullets[i] = this.bullets[this.bullets.length - 1]; this.bullets.pop(); }
      }
    }
    bulletHitEnemy(b, e, hx, hy) {
      const ang = Math.atan2(b.vy, b.vx);
      if (!b.counted && !this.demo) { b.counted = true; this.stats.hits++; }
      if (b.kind === 'rocket') {
        this.damageEnemy(e, b.dmg * 0.5, { explosive: true, ang });
        this.explode(hx, hy, b.splash, b.dmg, { hurtsPlayer: false });
        return;
      }
      const kb = b.knock || 60;
      this.damageEnemy(e, b.dmg, { kx: Math.cos(ang) * kb, ky: Math.sin(ang) * kb, ang });
      if (b.kind === 'flame') { e.burn = 2.2; e.burnDmg = b.dmg * 0.6; return; }
      if (e.armor > 0) { this.particles.sparks(hx, hy, ang + Math.PI, 5, '#cfe3ff', 0.9, 300); MS.Audio.play('armorHit'); }
      else { this.particles.blood(hx, hy, ang, 4, e.pal.blood, 170); MS.Audio.play('hit'); }
      if (b.explosive) this.explode(hx, hy, 62, b.dmg * 0.75, { small: true, hurtsPlayer: false });
    }
    bulletImpact(b, hx, hy, ob) {
      const ang = Math.atan2(b.vy, b.vx);
      if (b.kind === 'rocket') { this.explode(hx, hy, b.splash, b.dmg, { hurtsPlayer: false }); }
      else if (b.kind === 'flame') { this.particles.flame(hx, hy); }
      else {
        this.particles.sparks(hx, hy, ang + Math.PI, 4, '#ffd27a', 0.9, 260);
        this.particles.spawn({ x: hx, y: hy, vx: -Math.cos(ang) * 40, vy: -Math.sin(ang) * 40, life: 0.4, size: 3, size2: 9, color: 'rgba(150,140,120,0.35)', type: 'smoke', drag: 3 });
        if (b.explosive) this.explode(hx, hy, 62, b.dmg * 0.75, { small: true, hurtsPlayer: false });
      }
      if (ob && ob.explosive) this.damageBarrel(ob, b.dmg);
    }

    /* ---------- düşman mermileri ---------- */
    spawnEnemyBullet(o) { o.t = 0; o.h = 0; if (o.kind === 'lob') { o.sx = o.x; o.sy = o.y; } this.ebullets.push(o); }
    updateEnemyBullets(dt) {
      const p = this.player;
      for (let i = this.ebullets.length - 1; i >= 0; i--) {
        const b = this.ebullets[i];
        b.t += dt;
        let rm = false;
        if (b.kind === 'lob') {
          const k = Math.min(1, b.t / b.dur);
          b.x = U.lerp(b.sx, b.tx, k); b.y = U.lerp(b.sy, b.ty, k); b.h = Math.sin(k * Math.PI) * b.arc;
          if (k >= 1) { rm = true; this.lobLand(b); }
        } else {
          const px = b.x, py = b.y;
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.t >= b.life || b.x < 0 || b.y < 0 || b.x > this.w || b.y > this.h) rm = true;
          else if (this.map.segmentHit(px, py, b.x, b.y)) { rm = true; this.particles.sparks(b.x, b.y, Math.atan2(-b.vy, -b.vx), 4, b.color, 1, 160); }
          else if (p.alive && U.dist2(b.x, b.y, p.x, p.y) < (b.r + p.r) * (b.r + p.r)) {
            rm = true;
            this.hurtPlayer(b.dmg, b.x - b.vx * 0.05, b.y - b.vy * 0.05);
            this.particles.blood(b.x, b.y, Math.atan2(b.vy, b.vx), 6, b.color, 140);
          }
        }
        if (rm) { this.ebullets[i] = this.ebullets[this.ebullets.length - 1]; this.ebullets.pop(); }
      }
    }
    lobLand(b) {
      const p = this.player;
      if (b.pool) {
        this.addHazard({ type: 'pool', x: b.tx, y: b.ty, r: b.pool.r, dur: b.pool.dur, dps: b.pool.dps, color: b.color });
        this.particles.blood(b.tx, b.ty, 0, 10, b.color, 200);
        this.particles.blood(b.tx, b.ty, Math.PI, 10, b.color, 200);
        MS.Audio.play('spit');
      } else {
        this.particles.debris(b.tx, b.ty, 10, ['#6a6258', '#4a443c', '#8a7f70']);
        this.particles.dust(b.tx, b.ty, 10, b.aoe * 0.6);
        this.particles.ring(b.tx, b.ty, 10, b.aoe * 1.1, '#e8d7b0', 0.35, 6);
        this.particles.decal(b.tx, b.ty, b.aoe * 0.5, null, 'scorch');
        MS.Audio.play('rockLand');
        this.addShake(0.25 * U.clamp(1 - U.dist(b.tx, b.ty, p.x, p.y) / 800, 0.2, 1));
        if (p.alive && U.dist(b.tx, b.ty, p.x, p.y) < b.aoe + p.r * 0.5) this.hurtPlayer(b.dmg, b.tx, b.ty);
      }
    }

    /* ---------- tehlike alanları (uyarı + gecikmeli hasar, zehir havuzları) ---------- */
    addHazard(h) { h.t = 0; h.fired = false; h.fxT = 0; h.tick = 0; this.hazards.push(h); return h; }
    updateHazards(dt) {
      const p = this.player;
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        h.t += dt;
        let rm = false;
        if (h.type === 'pool') {
          h.tick -= dt;
          if (h.tick <= 0) {
            h.tick = 0.3;
            if (p.alive && U.dist2(h.x, h.y, p.x, p.y) < (h.r + p.r * 0.3) ** 2 && h.t > 0.2) this.hurtPlayer(h.dps * 0.3);
            if (Math.random() < 0.5) this.particles.spawn({ x: h.x + U.rand(-h.r, h.r) * 0.7, y: h.y + U.rand(-h.r, h.r) * 0.7, life: 0.6, size: 2, size2: 6, color: h.color, type: 'ring', add: true, width: 1.5, alpha: 0.6 });
          }
          if (h.t >= h.dur) rm = true;
        } else if (!h.fired) {
          if (h.t >= h.warn) {
            h.fired = true;
            if (!h.visual) {
              let inside = false;
              if (h.type === 'circle') inside = U.dist2(h.x, h.y, p.x, p.y) < (h.r + p.r * 0.5) ** 2;
              else inside = U.pointSegDist2(p.x, p.y, h.x1, h.y1, h.x2, h.y2) < (h.w / 2 + p.r * 0.5) ** 2;
              if (inside && p.alive) this.hurtPlayer(h.dmg, h.type === 'circle' ? h.x : h.x1, h.type === 'circle' ? h.y : h.y1);
              this.hazardFx(h);
            } else rm = true;
          }
        } else {
          h.fxT += dt;
          if (h.fxT > 0.4) rm = true;
        }
        if (rm) this.hazards.splice(i, 1);
      }
    }
    hazardFx(h) {
      const P = this.particles;
      if (h.type === 'circle') {
        if (h.style === 'slam') {
          P.ring(h.x, h.y, 20, h.r * 1.1, '#e8d7b0', 0.45, 10);
          P.dust(h.x, h.y, 22, h.r * 0.7);
          P.debris(h.x, h.y, 10, ['#5f5d56', '#45433d']);
          P.decal(h.x, h.y, h.r * 0.6, null, 'scorch');
          MS.Audio.play('bossSlam');
          this.addShake(0.6 * U.clamp(1 - U.dist(h.x, h.y, this.player.x, this.player.y) / 900, 0.2, 1));
        } else {
          P.debris(h.x, h.y, 5, ['#e6d8bd', '#a89a80']);
          P.dust(h.x, h.y, 4, h.r * 0.6);
          MS.Audio.play('rockLand');
        }
      } else {
        const n = 8;
        for (let k = 0; k <= n; k++) {
          const x = U.lerp(h.x1, h.x2, k / n), y = U.lerp(h.y1, h.y2, k / n);
          P.dust(x, y, 1, 20);
        }
        MS.Audio.play('crash');
        this.addShake(0.15);
      }
    }

    /* ---------- droplar ---------- */
    pickDropType(fromEnemy) {
      const p = this.player;
      const rifle = p.weapons.find(w => w.def.id === 'rifle');
      const ammoLow = rifle ? rifle.mag + rifle.reserve < 90 : true;
      const list = [];
      for (const k in MS.DROPS) {
        let wgt = MS.DROPS[k].w;
        if (k === 'health') { if (p.hp < p.maxHp * 0.5) wgt *= 2.2; else if (p.hp >= p.maxHp) wgt *= 0.3; }
        if (k === 'ammo' && ammoLow) wgt *= 2.5;
        if (k === 'weapon') wgt = this.level >= 2 ? (fromEnemy ? 0.6 : wgt) : 0;
        if (wgt > 0) list.push({ item: k, w: wgt });
      }
      return U.weighted(list);
    }
    spawnRandomDrop() {
      if (this.drops.length >= MS.CFG.MAX_DROPS) return;
      const p = this.player;
      for (let k = 0; k < 30; k++) {
        let x, y;
        if (Math.random() < 0.65) { const a = Math.random() * TAU, d = U.rand(250, 750); x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d; }
        else { x = U.rand(150, this.w - 150); y = U.rand(150, this.h - 150); }
        if (x < 100 || y < 100 || x > this.w - 100 || y > this.h - 100) continue;
        if (!this.map.isFree(x, y, 26)) continue;
        this.spawnDrop(this.pickDropType(false), x, y, true);
        return;
      }
    }
    spawnDrop(type, x, y, fromSky, lifeBonus) {
      const d = { type, x, y, life: MS.CFG.DROP_LIFE + (lifeBonus || 0), spawn: 0, seed: Math.random() * 10, fall: fromSky ? 0.55 : 0 };
      this.drops.push(d);
      const col = MS.DROPS[type].color;
      if (!fromSky) { this.particles.ring(x, y, 4, 46, col, 0.5, 4); this.particles.glow(x, y, 50, col, 0.4); }
      if (!this.demo) MS.Audio.play('dropSpawn');
      return d;
    }
    updateDrops(dt) {
      const p = this.player, C = MS.CFG.PLAYER;
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        if (d.fall > 0) {
          d.fall -= dt;
          if (d.fall <= 0) {
            const col = MS.DROPS[d.type].color;
            this.particles.ring(d.x, d.y, 4, 56, col, 0.5, 5);
            this.particles.glow(d.x, d.y, 70, col, 0.4);
            this.particles.dust(d.x, d.y, 6, 18);
            this.particles.sparks(d.x, d.y, -Math.PI / 2, 8, col, Math.PI, 260);
          }
          continue;
        }
        d.life -= dt; d.spawn = Math.min(1, d.spawn + dt * 2.5);
        if (d.life <= 0) {
          this.particles.smoke(d.x, d.y, 5, 'rgba(200,200,200,0.25)');
          this.drops.splice(i, 1); continue;
        }
        if (!p.alive || this.demo) continue;
        const dx = p.x - d.x, dy = p.y - d.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < C.magnetR && d.spawn >= 1) {
          const s = ((1 - dist / C.magnetR) * 520 + 40) * dt;
          d.x += dx / dist * Math.min(dist, s); d.y += dy / dist * Math.min(dist, s);
        }
        if (dist < C.pickupR + p.r * 0.5) { this.collectDrop(d); this.drops.splice(i, 1); }
      }
    }
    collectDrop(d) {
      const p = this.player, def = MS.DROPS[d.type];
      this.stats.drops++;
      let label = def.name, big = false;
      switch (d.type) {
        case 'ammo': p.addAmmo(); MS.Audio.play('pickup'); label = '+ MERMİ'; break;
        case 'health': {
          const before = p.hp;
          p.hp = Math.min(p.maxHp, p.hp + def.heal);
          MS.Audio.play('heal'); label = '+' + Math.round(p.hp - before) + ' CAN';
          for (let k = 0; k < 6; k++) this.particles.spawn({ x: p.x + U.rand(-14, 14), y: p.y + U.rand(-14, 14), vy: -60, life: 0.7, size: 7, size2: 2, color: '#3ddc84', type: 'glow', add: true, drag: 1 });
          break;
        }
        case 'weapon': {
          const notOwned = MS.SPECIAL_WEAPONS.filter(id => !p.weapons.some(w => w.def.id === id));
          const id = U.pick(notOwned.length ? notOwned : MS.SPECIAL_WEAPONS);
          p.addWeapon(id);
          MS.Audio.play('weaponPickup');
          label = MS.WEAPONS[id].name; big = true;
          break;
        }
        default:
          p.pw[d.type] = def.dur;
          MS.Audio.play('powerup'); big = true;
      }
      this.particles.ring(d.x, d.y, 8, 64, def.color, 0.4, 5);
      this.particles.sparks(d.x, d.y, -Math.PI / 2, 10, def.color, Math.PI, 300);
      this.ui('pickup', label, def.color, big);
    }

    /* ======================= KAMERA ======================= */
    updateCamera(dt) {
      const c = this.cam, p = this.player;
      c.zoom = U.clamp(Math.min(c.vw, c.vh * 1.7) / 1500, 0.55, 1.25);
      let tx = p.x, ty = p.y;
      if (!this.demo && p.alive) {
        tx += U.clamp((p.aimX - p.x) * 0.18, -150, 150);
        ty += U.clamp((p.aimY - p.y) * 0.18, -110, 110);
      }
      const k = 1 - Math.exp(-dt * (this.demo ? 1.5 : 7));
      c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
      const hw = c.vw / 2 / c.zoom, hh = c.vh / 2 / c.zoom, m = 140;
      c.x = hw * 2 > this.w + m * 2 ? this.w / 2 : U.clamp(c.x, hw - m, this.w - hw + m);
      c.y = hh * 2 > this.h + m * 2 ? this.h / 2 : U.clamp(c.y, hh - m, this.h - hh + m);
      const kd = Math.exp(-dt * 14); c.kx *= kd; c.ky *= kd;
      c.trauma = Math.max(0, c.trauma - dt * 1.6);
      const s = MS.settings.shake ? c.trauma * c.trauma * 22 : 0;
      c.ox = (Math.random() * 2 - 1) * s + c.kx; c.oy = (Math.random() * 2 - 1) * s + c.ky;
      const v = this.view, mg = 60;
      v.x0 = c.x + c.ox - hw - mg; v.x1 = c.x + c.ox + hw + mg; v.y0 = c.y + c.oy - hh - mg; v.y1 = c.y + c.oy + hh + mg;
    }

    /* ======================= RENDER ======================= */
    inView(x, y, r) { const v = this.view; return x + r > v.x0 && x - r < v.x1 && y + r > v.y0 && y - r < v.y1; }
    applyCam(ctx) {
      const c = this.cam;
      ctx.translate(c.vw / 2, c.vh / 2); ctx.scale(c.zoom, c.zoom); ctx.translate(-(c.x + c.ox), -(c.y + c.oy));
    }
    render(ctx, vw, vh, showCrosshair) {
      const c = this.cam, t = this.animT;
      c.vw = vw; c.vh = vh;
      if (!this.view.x1) this.updateCamera(0);
      ctx.fillStyle = '#060707'; ctx.fillRect(0, 0, vw, vh);
      ctx.save();
      this.applyCam(ctx);
      const v = this.view;
      this.map.drawGround(ctx, v);
      this.map.drawBorder(ctx, v);
      this.particles.drawDecals(ctx, v);
      this.drawHazards(ctx, t);
      this.map.drawObstacles(ctx, v);
      for (const d of this.drops) if (d.fall <= 0 && this.inView(d.x, d.y, 40)) MS.Draw.drop(ctx, d, t);
      this.drawLobShadows(ctx);
      for (const e of this.enemies) if (!e.flying && this.inView(e.x, e.y, 40)) MS.Draw.enemy(ctx, e, t);
      for (const b of this.bosses) if (!b.flying && this.inView(b.x, b.y, b.r * 2)) b.draw(ctx, t);
      MS.Draw.player(ctx, this.player, t);
      this.drawBulletsNormal(ctx);
      this.drawEnemyBullets(ctx, t);
      for (const e of this.enemies) if (e.flying && this.inView(e.x, e.y, 60)) MS.Draw.enemy(ctx, e, t);
      for (const b of this.bosses) if (b.flying && this.inView(b.x, b.y, b.r * 3)) b.draw(ctx, t);
      this.drawFallingDrops(ctx, t);
      this.particles.draw(ctx, v, false);
      ctx.restore();

      // Atmosfer karanlığı (oyuncu merkezli)
      const O = Overlay.get(vw, vh), p = this.player;
      const sx = (p.x - (c.x + c.ox)) * c.zoom + vw / 2, sy = (p.y - (c.y + c.oy)) * c.zoom + vh / 2;
      ctx.drawImage(O.dark, sx - vw, sy - vh, vw * 2, vh * 2);

      // Işıklı (additive) katman
      ctx.save();
      this.applyCam(ctx);
      ctx.globalCompositeOperation = 'lighter';
      this.drawBulletsGlow(ctx);
      this.drawBeams(ctx);
      this.particles.draw(ctx, v, true);
      MS.Draw.playerFx(ctx, p, t);
      ctx.restore();

      this.drawIndicators(ctx, vw, vh, t);
      this.drawScreenFx(ctx, vw, vh, t, O);
      if (showCrosshair && p.alive) this.drawCrosshair(ctx, t);
    }

    drawHazards(ctx, t) {
      for (const h of this.hazards) {
        if (h.type === 'pool') {
          const fadeIn = Math.min(1, h.t / 0.3), fadeOut = Math.min(1, (h.dur - h.t) / 0.8), a = Math.min(fadeIn, fadeOut);
          ctx.globalAlpha = 0.55 * a;
          ctx.drawImage(MS.glowSprite(h.color), h.x - h.r * 1.3, h.y - h.r * 1.3, h.r * 2.6, h.r * 2.6);
          ctx.globalAlpha = 0.35 * a;
          ctx.fillStyle = h.color; U.circ(ctx, h.x, h.y, h.r * (0.9 + Math.sin(t * 3 + h.x) * 0.03)); ctx.fill();
          ctx.globalAlpha = 0.6 * a;
          ctx.strokeStyle = h.color; ctx.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            const bt = (t * 0.8 + k * 0.33 + h.x * 0.01) % 1;
            const bx = h.x + Math.cos(k * 2.1 + h.y) * h.r * 0.5, by = h.y + Math.sin(k * 2.1 + h.x) * h.r * 0.5;
            ctx.globalAlpha = 0.6 * a * (1 - bt);
            U.circ(ctx, bx, by, 3 + bt * 8); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          continue;
        }
        if (!h.fired) {
          const k = Math.min(1, h.t / h.warn), pulse = 0.5 + 0.5 * Math.sin(t * 22);
          const col = h.style === 'charge' ? '255,170,40' : '255,40,30';
          if (h.type === 'circle') {
            ctx.fillStyle = 'rgba(' + col + ',' + (0.1 + 0.12 * k) + ')';
            U.circ(ctx, h.x, h.y, h.r); ctx.fill();
            ctx.fillStyle = 'rgba(' + col + ',0.28)';
            U.circ(ctx, h.x, h.y, h.r * k); ctx.fill();
            ctx.strokeStyle = 'rgba(' + col + ',' + (0.5 + 0.4 * pulse) + ')'; ctx.lineWidth = 3;
            U.circ(ctx, h.x, h.y, h.r); ctx.stroke();
          } else {
            const a = Math.atan2(h.y2 - h.y1, h.x2 - h.x1), L = Math.hypot(h.x2 - h.x1, h.y2 - h.y1);
            ctx.save(); ctx.translate(h.x1, h.y1); ctx.rotate(a);
            ctx.fillStyle = 'rgba(' + col + ',' + (0.1 + 0.12 * k) + ')'; ctx.fillRect(0, -h.w / 2, L, h.w);
            ctx.fillStyle = 'rgba(' + col + ',0.28)'; ctx.fillRect(0, -h.w / 2, L * k, h.w);
            ctx.strokeStyle = 'rgba(' + col + ',' + (0.5 + 0.4 * pulse) + ')'; ctx.lineWidth = 2.5; ctx.strokeRect(0, -h.w / 2, L, h.w);
            if (h.style === 'charge') {
              ctx.fillStyle = 'rgba(255,200,80,' + (0.4 + 0.4 * pulse) + ')';
              for (let x = 60; x < L; x += 90) { ctx.beginPath(); ctx.moveTo(x, -16); ctx.lineTo(x + 22, 0); ctx.lineTo(x, 16); ctx.lineTo(x + 8, 0); ctx.closePath(); ctx.fill(); }
            }
            ctx.restore();
          }
        } else {
          const f = h.fxT / 0.4, a = 1 - f;
          if (h.type === 'circle') {
            if (h.style === 'spike') {
              ctx.fillStyle = 'rgba(230,216,189,' + a + ')';
              for (let k = 0; k < 5; k++) {
                const ang = k / 5 * TAU + h.x, rr = h.r * 0.45, x = h.x + Math.cos(ang) * rr, y = h.y + Math.sin(ang) * rr, s = h.r * 0.5 * (f < 0.3 ? f / 0.3 : 1);
                U.tri(ctx, x - 6, y + 4, x + Math.cos(ang) * 2, y - s, x + 6, y + 4); ctx.fill();
              }
            } else {
              ctx.strokeStyle = 'rgba(20,16,12,' + a * 0.8 + ')'; ctx.lineWidth = 3;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) { const ang = k / 8 * TAU + h.y; ctx.moveTo(h.x + Math.cos(ang) * 20, h.y + Math.sin(ang) * 20); ctx.lineTo(h.x + Math.cos(ang + 0.2) * h.r * 0.6, h.y + Math.sin(ang + 0.2) * h.r * 0.6); ctx.lineTo(h.x + Math.cos(ang) * h.r * 0.95, h.y + Math.sin(ang) * h.r * 0.95); }
              ctx.stroke();
            }
          } else if (h.style === 'tentacle') {
            const a2 = Math.atan2(h.y2 - h.y1, h.x2 - h.x1), L = Math.hypot(h.x2 - h.x1, h.y2 - h.y1);
            const ext = f < 0.25 ? f / 0.25 : 1;
            ctx.save(); ctx.translate(h.x1, h.y1); ctx.rotate(a2); ctx.globalAlpha = a;
            ctx.fillStyle = h.color || '#3f6f8f';
            ctx.beginPath(); ctx.moveTo(0, -h.w * 0.45);
            ctx.quadraticCurveTo(L * ext * 0.5, -h.w * 0.35 + Math.sin(t * 20) * 6, L * ext, 0);
            ctx.quadraticCurveTo(L * ext * 0.5, h.w * 0.35, 0, h.w * 0.45); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,220,230,0.6)';
            for (let x = 30; x < L * ext - 20; x += 34) { U.circ(ctx, x, 0, 4 * (1 - x / L)); ctx.fill(); }
            ctx.restore(); ctx.globalAlpha = 1;
          }
        }
      }
    }
    drawLobShadows(ctx) {
      for (const b of this.ebullets) {
        if (b.kind !== 'lob') continue;
        const k = Math.min(1, b.t / b.dur), R = b.pool ? b.pool.r : b.aoe;
        ctx.strokeStyle = b.pool ? U.rgba('#a6ff2e', 0.7) : 'rgba(255,60,40,0.75)'; ctx.lineWidth = 2;
        U.circ(ctx, b.tx, b.ty, R); ctx.stroke();
        ctx.fillStyle = b.pool ? 'rgba(160,255,60,0.12)' : 'rgba(255,40,30,0.15)';
        U.circ(ctx, b.tx, b.ty, R * k); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        U.ell(ctx, b.x, b.y, b.r * (1 - b.h / 400), b.r * 0.6 * (1 - b.h / 400)); ctx.fill();
      }
    }
    drawBulletsNormal(ctx) {
      for (const b of this.bullets) {
        if (b.kind !== 'rocket') continue;
        const a = Math.atan2(b.vy, b.vx);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = '#4a5532'; ctx.fillRect(-9, -3, 14, 6);
        ctx.fillStyle = '#7a8a4a'; U.tri(ctx, 5, -3, 11, 0, 5, 3); ctx.fill();
        ctx.fillStyle = '#2c3420'; U.tri(ctx, -9, -3, -13, -6, -6, -3); ctx.fill(); U.tri(ctx, -9, 3, -13, 6, -6, 3); ctx.fill();
        ctx.restore();
      }
    }
    drawBulletsGlow(ctx) {
      for (const b of this.bullets) {
        if (!this.inView(b.x, b.y, 40)) continue;
        if (b.kind === 'bullet') {
          ctx.strokeStyle = b.explosive ? '#e879f9' : b.color; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.globalAlpha = 0.7;
          ctx.drawImage(MS.glowSprite(b.explosive ? '#e879f9' : b.color), b.x - 8, b.y - 8, 16, 16);
        } else if (b.kind === 'flame') {
          const f = b.t / b.life, s = 9 + f * 26;
          ctx.globalAlpha = 0.85 * (1 - f * 0.7);
          ctx.drawImage(MS.glowSprite(f < 0.25 ? '#fff2b0' : f < 0.55 ? '#ff9a2e' : '#d8401a'), b.x - s, b.y - s, s * 2, s * 2);
        } else if (b.kind === 'rocket') {
          ctx.globalAlpha = 0.9;
          const a = Math.atan2(b.vy, b.vx);
          ctx.drawImage(MS.glowSprite('#ff9a2e'), b.x - Math.cos(a) * 14 - 14, b.y - Math.sin(a) * 14 - 14, 28, 28);
        }
      }
      ctx.globalAlpha = 1;
      for (const b of this.ebullets) {
        if (b.kind === 'lob' || !this.inView(b.x, b.y, 30)) continue;
        ctx.globalAlpha = 0.7;
        ctx.drawImage(MS.glowSprite(b.color), b.x - b.r * 2.6, b.y - b.r * 2.6, b.r * 5.2, b.r * 5.2);
      }
      ctx.globalAlpha = 1;
    }
    drawEnemyBullets(ctx, t) {
      for (const b of this.ebullets) {
        if (!this.inView(b.x, b.y - (b.h || 0), 40)) continue;
        if (b.kind === 'lob') {
          const y = b.y - b.h;
          if (b.style === 'rock') {
            ctx.save(); ctx.translate(b.x, y); ctx.rotate(t * 6);
            ctx.fillStyle = '#6a6258'; ctx.beginPath();
            for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = b.r * (0.8 + ((k * 37) % 5) * 0.08); if (k) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#3a352f'; ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = b.color; U.circ(ctx, b.x, y, b.r); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.4)'; U.circ(ctx, b.x - 3, y - 3, b.r * 0.35); ctx.fill();
          }
        } else {
          ctx.fillStyle = b.kind === 'acid' ? '#1f2a0a' : '#1a0a14';
          U.circ(ctx, b.x, b.y, b.r + 1.5); ctx.fill();
          ctx.fillStyle = b.color; U.circ(ctx, b.x, b.y, b.r); ctx.fill();
          ctx.fillStyle = '#ffffff'; U.circ(ctx, b.x, b.y, b.r * 0.4); ctx.fill();
        }
      }
    }
    drawFallingDrops(ctx, t) {
      for (const d of this.drops) {
        if (d.fall <= 0 || !this.inView(d.x, d.y, 60)) continue;
        const k = d.fall / 0.55, col = MS.DROPS[d.type].color;
        ctx.globalAlpha = 0.5 * (1 - k * 0.5);
        ctx.fillStyle = U.rgba(col, 0.35); ctx.fillRect(d.x - 4, d.y - 600, 8, 600);
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(d.x, d.y - k * 420);
        U.roundRect(ctx, -12, -12, 24, 24, 5); ctx.fillStyle = '#14171b'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
    }
    drawBeams(ctx) {
      for (const b of this.beams) {
        const flick = 0.8 + Math.random() * 0.4;
        ctx.strokeStyle = b.color; ctx.globalAlpha = 0.35; ctx.lineWidth = 12 * flick;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    drawIndicators(ctx, vw, vh, t) {
      if (this.demo || !this.player.alive) return;
      const c = this.cam, m = 46;
      const arrow = (wx, wy, col, size, label) => {
        const sx = (wx - (c.x + c.ox)) * c.zoom + vw / 2, sy = (wy - (c.y + c.oy)) * c.zoom + vh / 2;
        if (sx > 0 && sx < vw && sy > 0 && sy < vh) return;
        const cx = vw / 2, cy = vh / 2, a = Math.atan2(sy - cy, sx - cx);
        const kx = (vw / 2 - m) / Math.abs(Math.cos(a) || 1e-6), ky = (vh / 2 - m) / Math.abs(Math.sin(a) || 1e-6);
        const d = Math.min(kx, ky), ax = cx + Math.cos(a) * d, ay = cy + Math.sin(a) * d;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
        ctx.fillStyle = col; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.6, -size * 0.7); ctx.lineTo(-size * 0.3, 0); ctx.lineTo(-size * 0.6, size * 0.7); ctx.closePath(); ctx.fill();
        ctx.restore();
        if (label) {
          ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 8);
          ctx.font = '800 12px Bahnschrift, Segoe UI, sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = col; ctx.fillText(label, ax - Math.cos(a) * 26, ay - Math.sin(a) * 26 + 4);
        }
        ctx.globalAlpha = 1;
      };
      const p = this.player;
      for (const d of this.drops) if (d.fall <= 0 && U.dist2(d.x, d.y, p.x, p.y) < 1400 * 1400) arrow(d.x, d.y, MS.DROPS[d.type].color, 9);
      for (const b of this.bosses) if (b.dying <= 0) arrow(b.x, b.y, '#ff3b30', 18, 'BOSS');
    }
    drawScreenFx(ctx, vw, vh, t, O) {
      const p = this.player;
      let red = this.hurtFlash;
      if (!this.demo && p.alive && p.hp < p.maxHp * 0.3) red = Math.max(red, 0.3 + 0.2 * Math.sin(t * 6));
      if (red > 0.01) { ctx.globalAlpha = Math.min(1, red); ctx.drawImage(O.red, 0, 0, vw, vh); ctx.globalAlpha = 1; }
      if (this.whiteFlash > 0.01) { ctx.fillStyle = 'rgba(255,250,235,' + this.whiteFlash * 0.7 + ')'; ctx.fillRect(0, 0, vw, vh); }
      if (this.over && !this.demo) {
        const k = Math.min(1, this.deathT / 1.8);
        ctx.fillStyle = 'rgba(30,0,0,' + k * 0.55 + ')'; ctx.fillRect(0, 0, vw, vh);
      }
    }
    drawCrosshair(ctx, t) {
      const I = MS.Input, p = this.player, d = p.wep.def;
      const x = I.mouse.x, y = I.mouse.y;
      const gap = 7 + (d.spread || 0.02) * 70 + p.recoil * 7 + p.moveAmt * 3;
      const col = p.reloadT > 0 ? '#f2b233' : '#e9ffd6';
      ctx.lineCap = 'round';
      for (const pass of [0, 1]) {
        ctx.strokeStyle = pass ? col : 'rgba(0,0,0,0.6)'; ctx.lineWidth = pass ? 2 : 4;
        ctx.beginPath();
        ctx.moveTo(x - gap - 8, y); ctx.lineTo(x - gap, y); ctx.moveTo(x + gap, y); ctx.lineTo(x + gap + 8, y);
        ctx.moveTo(x, y - gap - 8); ctx.lineTo(x, y - gap); ctx.moveTo(x, y + gap); ctx.lineTo(x, y + gap + 8);
        ctx.stroke();
      }
      ctx.fillStyle = col; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      if (p.reloadT > 0 && d.reload) {
        const k = 1 - p.reloadT / d.reload;
        ctx.strokeStyle = '#f2b233'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, gap + 14, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
      }
    }
  }

  MS.World = World;
})(window.MS);
