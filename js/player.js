/* Monster Survival — oyuncu: hareket, atılma, silah/mühimmat sistemi, güçlendirmeler */
(function (MS) {
  'use strict';
  const U = MS.U;

  class Player {
    constructor(world, x, y) {
      const C = MS.CFG.PLAYER;
      this.w = world; this.x = x; this.y = y; this.r = C.r; this.vx = 0; this.vy = 0;
      this.maxHp = C.maxHp; this.hp = this.maxHp; this.alive = true;
      this.angle = 0; this.anim = 0; this.moveAmt = 0;
      this.weapons = []; this.cur = 0;
      this.addWeapon('pistol', true); this.addWeapon('rifle', true);
      this.cur = this.weapons.findIndex(w => w.def.id === 'rifle');
      this.fireCd = 0; this.reloadT = 0; this.recoil = 0; this.muzzleT = 0; this.hurtT = 0; this.iframe = 0;
      this.dashT = 0; this.dashCd = 0; this.dashX = 0; this.dashY = 0; this.trail = []; this.trailT = 0;
      this.pw = { damage: 0, speed: 0, rapid: 0, explosive: 0, shield: 0 };
      this.emptyT = 0; this.stepT = 0;
      this.aimX = x + 100; this.aimY = y;
      this.wanderX = x; this.wanderY = y; this.wanderT = 0; // menü demo yapay zekası
    }
    get wep() { return this.weapons[this.cur]; }

    addWeapon(id, silent) {
      const def = MS.WEAPONS[id];
      const curInst = this.weapons[this.cur];
      let inst = this.weapons.find(w => w.def.id === id);
      if (!inst) {
        inst = { def, mag: def.mag || 0, reserve: def.infinite ? Infinity : (def.startReserve || 0), ammo: def.ammo || 0 };
        this.weapons.push(inst);
        this.weapons.sort((a, b) => a.def.slot - b.def.slot);
        if (curInst) this.cur = this.weapons.indexOf(curInst);
      } else if (def.ammo) inst.ammo = def.ammo;
      else if (!def.infinite) inst.reserve = Math.min(def.maxReserve, inst.reserve + def.mag * 3);
      if (!silent) this.switchTo(this.weapons.indexOf(inst), true);
      return inst;
    }
    switchTo(i, quiet) {
      if (i < 0 || i >= this.weapons.length || i === this.cur) return;
      this.cur = i; this.reloadT = 0; this.fireCd = Math.max(this.fireCd, 0.12);
      if (!quiet) MS.Audio.play('switch');
    }
    hasAmmo(inst) { return inst.def.ammo ? inst.ammo > 0 : inst.mag > 0; }
    startReload() {
      const w = this.wep, d = w.def;
      if (!d.mag || this.reloadT > 0 || w.mag >= d.mag || w.reserve <= 0) return;
      this.reloadT = d.reload;
      MS.Audio.play('reload');
    }
    finishReload() {
      const w = this.wep, d = w.def;
      if (!d.mag) return;
      const take = Math.min(d.mag - w.mag, w.reserve);
      w.mag += take;
      if (!d.infinite) w.reserve -= take;
      MS.Audio.play('reloadDone');
    }
    addAmmo() {
      for (const w of this.weapons) {
        const d = w.def;
        if (d.infinite) continue;
        if (d.ammo) w.ammo = Math.min(d.ammo, w.ammo + Math.ceil(d.ammo * 0.35));
        else w.reserve = Math.min(d.maxReserve, w.reserve + 120);
      }
      if (this.wep.def.id === 'pistol') this.switchTo(this.weapons.findIndex(w => w.def.id === 'rifle'));
    }
    removeEmptySpecial() {
      const inst = this.wep;
      if (!inst.def.ammo || inst.ammo > 0) return;
      this.weapons.splice(this.cur, 1);
      const ri = this.weapons.findIndex(w => w.def.id === 'rifle');
      const rifle = this.weapons[ri];
      this.cur = rifle && (rifle.mag + rifle.reserve) > 0 ? ri : this.weapons.findIndex(w => w.def.id === 'pistol');
      this.reloadT = 0;
      this.w.ui('pickup', inst.def.short + ' — MÜHİMMAT BİTTİ', '#ff8a80');
    }

    update(dt) {
      const w = this.w, I = MS.Input, C = MS.CFG.PLAYER;
      for (const k in this.pw) if (this.pw[k] > 0) this.pw[k] = Math.max(0, this.pw[k] - dt);
      this.hurtT -= dt; this.iframe -= dt; this.muzzleT -= dt; this.dashCd -= dt; this.emptyT -= dt;
      this.recoil = Math.max(0, this.recoil - dt * 8);
      for (let i = this.trail.length - 1; i >= 0; i--) { this.trail[i].t -= dt; if (this.trail[i].t <= 0) this.trail.splice(i, 1); }
      if (!this.alive) return;

      let mx = 0, my = 0, wantFire = false, wantDash = false;
      if (w.demo) {
        const r = this.demoAI(dt); mx = r.mx; my = r.my; wantFire = r.fire;
      } else if (!w.over) {
        const m = w.screenToWorld(I.mouse.x, I.mouse.y);
        this.aimX = m.x; this.aimY = m.y;
        this.angle = Math.atan2(this.aimY - this.y, this.aimX - this.x);
        if (I.isDown('KeyA', 'ArrowLeft')) mx -= 1;
        if (I.isDown('KeyD', 'ArrowRight')) mx += 1;
        if (I.isDown('KeyW', 'ArrowUp')) my -= 1;
        if (I.isDown('KeyS', 'ArrowDown')) my += 1;
        wantFire = I.mouse.down;
        wantDash = I.wasPressed('Space') || I.wasPressed('ShiftLeft') || I.wasPressed('ShiftRight');
        for (let s = 1; s <= 7; s++) {
          if (I.wasPressed('Digit' + s) || I.wasPressed('Numpad' + s)) {
            const i = this.weapons.findIndex(x => x.def.slot === s);
            if (i >= 0) this.switchTo(i);
          }
        }
        if (I.wheel) this.switchTo((this.cur + (I.wheel > 0 ? 1 : -1) + this.weapons.length) % this.weapons.length);
        if (I.wasPressed('KeyR')) this.startReload();
      }
      const ml = Math.hypot(mx, my);
      if (ml > 0) { mx /= ml; my /= ml; }

      // Atılma
      if (wantDash && this.dashCd <= 0 && this.dashT <= 0) {
        let dx = mx, dy = my;
        if (!ml) { dx = Math.cos(this.angle); dy = Math.sin(this.angle); }
        this.dashX = dx; this.dashY = dy; this.dashT = C.dashTime; this.dashCd = C.dashCd;
        MS.Audio.play('dash');
        w.particles.dust(this.x, this.y, 6, 14);
      }
      const spd = C.speed * (this.pw.speed > 0 ? 1.4 : 1);
      if (this.dashT > 0) {
        this.dashT -= dt;
        this.vx = this.dashX * C.dashSpeed; this.vy = this.dashY * C.dashSpeed;
        this.trailT -= dt;
        if (this.trailT <= 0) { this.trailT = 0.03; this.trail.push({ x: this.x, y: this.y, a: this.angle, t: 0.3 }); }
      } else {
        const k = Math.min(1, C.accel * dt);
        this.vx += (mx * spd - this.vx) * k; this.vy += (my * spd - this.vy) * k;
      }
      this.x += this.vx * dt; this.y += this.vy * dt;
      w.map.collideCircle(this);
      const sp = Math.hypot(this.vx, this.vy);
      this.moveAmt = Math.min(1, sp / C.speed);
      this.anim += sp * dt * 0.065;
      if (this.pw.speed > 0 && sp > 60 && Math.random() < 0.5) {
        w.particles.spawn({ x: this.x + U.rand(-6, 6), y: this.y + U.rand(-6, 6), life: 0.35, size: 3, size2: 0.5, color: '#35c4ff', type: 'glow', add: true });
      }

      // Şarjör
      if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) { this.reloadT = 0; this.finishReload(); } }

      // Ateş
      this.fireCd -= dt;
      const inst = this.wep, def = inst.def;
      if (wantFire && this.fireCd <= 0 && this.reloadT <= 0) {
        if (this.hasAmmo(inst) || w.demo) {
          this.fire(inst);
          this.fireCd = 1 / (def.rate * (this.pw.rapid > 0 ? 1.6 : 1));
        } else {
          if (def.mag && inst.reserve > 0) this.startReload();
          else if (def.id === 'rifle') {
            this.switchTo(this.weapons.findIndex(x => x.def.id === 'pistol'));
            w.ui('pickup', 'MERMİ BİTTİ — TABANCAYA GEÇİLDİ', '#ff8a80');
          }
          if (this.emptyT <= 0) { MS.Audio.play('empty'); this.emptyT = 0.3; }
        }
      }
      if (!w.demo) {
        if (def.mag && inst.mag === 0 && inst.reserve > 0 && this.reloadT <= 0) this.startReload();
        if (def.ammo && inst.ammo <= 0) this.removeEmptySpecial();
      }
    }

    fire(inst) {
      const w = this.w, d = inst.def, a = this.angle;
      const dmgMul = this.pw.damage > 0 ? 1.8 : 1;
      const ca = Math.cos(a), sa = Math.sin(a);
      const L = d.len + 2;
      const mx = this.x + ca * L - sa * 5, my = this.y + sa * L + ca * 5;
      if (!w.demo) {
        if (d.ammo) inst.ammo--; else if (d.mag) inst.mag--;
        w.stats.shots += d.pellets || 1;
      }
      if (d.kind === 'beam') {
        w.fireBeam(mx, my, a, d, dmgMul);
      } else {
        const moving = this.moveAmt > 0.3 ? 1.25 : 1;
        for (let i = 0; i < d.pellets; i++) {
          const spr = d.pellets > 1 ? (i / (d.pellets - 1) - 0.5) * d.spread * 2 + U.rand(-0.04, 0.04) : U.rand(-d.spread, d.spread) * moving;
          const ang = a + spr;
          const spd = d.speed * (d.pellets > 1 ? U.rand(0.85, 1.1) : d.kind === 'flame' ? U.rand(0.8, 1.15) : 1);
          w.spawnBullet({
            x: mx, y: my, px: this.x, py: this.y,
            vx: Math.cos(ang) * spd + (d.kind === 'flame' ? this.vx * 0.5 : 0),
            vy: Math.sin(ang) * spd + (d.kind === 'flame' ? this.vy * 0.5 : 0),
            dmg: d.dmg * dmgMul, life: d.range / spd * (d.kind === 'flame' ? U.rand(0.75, 1) : 1),
            kind: d.kind, color: d.color, pierce: d.pierce || (d.kind === 'flame' ? 3 : 0),
            splash: d.splash || 0, knock: d.knock || 60,
            explosive: this.pw.explosive > 0 && d.kind === 'bullet',
          });
        }
      }
      if (d.kind === 'bullet' || d.kind === 'rocket') {
        w.particles.muzzle(mx, my, a, d.color);
        this.muzzleT = 0.05;
        if (d.kind === 'bullet') w.particles.shell(this.x + ca * 6 - sa * 7, this.y + sa * 6 + ca * 7, a);
      }
      if (d.kind === 'rocket') w.particles.smoke(this.x - ca * 14, this.y - sa * 14, 4, 'rgba(170,170,160,0.35)');
      MS.Audio.play(d.snd);
      this.recoil = Math.min(1.5, this.recoil + d.kick * 0.22);
      w.addShake(d.shake);
      w.cam.kx -= ca * d.kick; w.cam.ky -= sa * d.kick;
    }

    /* Ana menü arka planındaki otomatik asker */
    demoAI(dt) {
      const w = this.w;
      let best = null, bd = 1e12;
      for (const e of w.enemies) {
        if (e.dying > 0) continue;
        const d2 = U.dist2(this.x, this.y, e.x, e.y);
        if (d2 < bd) { bd = d2; best = e; }
      }
      this.wanderT -= dt;
      if (this.wanderT <= 0 || U.dist2(this.x, this.y, this.wanderX, this.wanderY) < 900) {
        this.wanderT = U.rand(2, 4);
        this.wanderX = U.clamp(this.x + U.rand(-500, 500), 500, w.w - 500);
        this.wanderY = U.clamp(this.y + U.rand(-500, 500), 500, w.h - 500);
      }
      let mx = this.wanderX - this.x, my = this.wanderY - this.y, fire = false;
      if (best) {
        const d = Math.sqrt(bd), ta = Math.atan2(best.y - this.y, best.x - this.x);
        this.angle = U.turnTowards(this.angle, ta, dt * 7);
        if (d < 560) fire = Math.abs(U.wrapAngle(ta - this.angle)) < 0.2;
        if (d < 240) { mx = this.x - best.x; my = this.y - best.y; }
      } else this.angle = U.turnTowards(this.angle, Math.atan2(my, mx), dt * 3);
      const ml = Math.hypot(mx, my) || 1;
      return { mx: mx / ml * 0.6, my: my / ml * 0.6, fire };
    }
  }

  MS.Player = Player;
})(window.MS);
