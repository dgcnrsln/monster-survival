/* Monster Survival — boss canavarlar: tanımlar, saldırı kalıpları, çizimler */
(function (MS) {
  'use strict';
  const U = MS.U, TAU = U.TAU;
  const ell = U.ell, circ = U.circ, tri = U.tri;

  /* ======================= TANIMLAR ======================= */
  const DEFS = [
    { id: 'behemoth', name: 'BEHEMOTH', title: 'DEVASA MUTANT', r: 66, hp: 1250, speed: 95, dmg: 22,
      attacks: ['slam', 'charge', 'shockline'], evolved: ['rocks', 'summon'], minions: ['runner', 'brute'],
      pal: [
        { flesh: '#9c4a3c', muscle: '#6e2a22', dark: '#3a1612', bone: '#e6d8bd', tumor: '#c7834f', mouth: '#2a0606', eye: '#ffdd33', shot: '#ff6a3d', blood: '#7a0f0f' },
        { flesh: '#5d3f7a', muscle: '#3b2150', dark: '#1c0f28', bone: '#d6f3ff', tumor: '#9b5cd6', mouth: '#12051d', eye: '#4dfcff', shot: '#b45cff', blood: '#4a0f6e' }] },
    { id: 'colossus', name: 'DEMİR KOLOS', title: 'ZIRHLI CANAVAR', r: 72, hp: 1500, speed: 68, dmg: 26, armor: 0.4,
      attacks: ['rocks', 'slam', 'burst'], evolved: ['shockline', 'charge'], minions: ['brute'],
      pal: [
        { dark: '#22252b', plate: '#5f6b78', plateLight: '#9aa8b8', stone: '#4b4d52', glow: '#ff7a1a', eye: '#ffb347', shot: '#ff8a2a', blood: '#3a1a0a' },
        { dark: '#2b2014', plate: '#7a6a3a', plateLight: '#d8c070', stone: '#5a4a30', glow: '#ff2a2a', eye: '#ff3030', shot: '#ff3a3a', blood: '#4a0a0a' }] },
    { id: 'plague', name: 'VEBA ANASI', title: 'ZEHİRLİ BOSS', r: 64, hp: 1350, speed: 84, dmg: 18, trail: true,
      attacks: ['pools', 'volley', 'summon'], evolved: ['burst'], minions: ['bomber', 'walker', 'spitter'],
      pal: [
        { body: '#4f6b2a', skin: '#7d9a3c', dark: '#1f2a10', glow: '#b6ff3b', eye: '#ff3b3b', shot: '#a6ff2e', blood: '#5c8a14' },
        { body: '#2a5a5a', skin: '#3c8a8a', dark: '#0f2424', glow: '#3bffd5', eye: '#ff8a3b', shot: '#3bffd5', blood: '#147a6a' }] },
    { id: 'skyterror', name: 'GÖK DEHŞETİ', title: 'DEV UÇAN CANAVAR', r: 62, hp: 1300, speed: 135, dmg: 20, flying: true,
      attacks: ['dive', 'burst', 'volley', 'summon'], evolved: ['spiral'], minions: ['flyer'],
      pal: [
        { body: '#3b2b4a', wing: 'rgba(110,64,132,0.88)', bone: '#cbb8a0', dark: '#1a1222', eye: '#ff3b5c', shot: '#ff4dbb', blood: '#4a0f2a' },
        { body: '#4a1a1a', wing: 'rgba(150,40,30,0.88)', bone: '#f0d080', dark: '#200808', eye: '#ffd23b', shot: '#ffae2e', blood: '#5a0f0f' }] },
    { id: 'hydra', name: 'KRAKEN', title: 'ÇOK KOLLU CANAVAR', r: 66, hp: 1650, speed: 74, dmg: 22,
      attacks: ['tentacles', 'spiral', 'volley', 'slam'], evolved: ['pools', 'summon'], minions: ['splitter'],
      pal: [
        { body: '#2c4a6b', skin: '#3f6f8f', dark: '#13243a', sucker: '#d8b8c8', bone: '#efe6d0', eye: '#ffe14d', shot: '#4dd2ff', blood: '#1a3f6b' },
        { body: '#6b2c4a', skin: '#8f3f6f', dark: '#3a1324', sucker: '#ffd8a8', bone: '#ffffff', eye: '#7dff4d', shot: '#ff4d9a', blood: '#6b1a3f' }] },
    { id: 'apex', name: 'APEX', title: 'EVRİMLEŞMİŞ MUTANT', r: 64, hp: 1850, speed: 112, dmg: 25,
      attacks: ['charge', 'spiral', 'pools', 'tentacles', 'summon', 'shockline'], evolved: ['burst', 'volley'], minions: ['leaper', 'runner'],
      pal: [
        { body: '#1d1f2b', skin: '#2e3346', dark: '#0b0c12', energy: '#b84dff', blade: '#d8dbe8', eye: '#ff2d6a', shot: '#c45cff', blood: '#3a0f5a' },
        { body: '#2b1d1d', skin: '#46302e', dark: '#120b0b', energy: '#ff5a1f', blade: '#ffe0c0', eye: '#ffe14d', shot: '#ff7a2e', blood: '#5a1f0f' }] },
  ];
  MS.BOSS_DEFS = DEFS;
  const PREFIX = ['', 'EVRİMLEŞMİŞ ', 'KADİM ', 'KIYAMET '];
  MS.bossInfo = function (level) {
    const idx = (level - 1) % DEFS.length, tier = Math.floor((level - 1) / DEFS.length);
    const d = DEFS[idx];
    return { def: d, tier, name: PREFIX[Math.min(tier, 3)] + d.name, title: d.title + (tier > 0 ? ' · EVRİM ' + (tier + 1) : '') };
  };

  /* ======================= SALDIRILAR ======================= */
  // Her saldırı, update(dt) -> bitti mi? döndüren bir nesne üretir.
  function clampIn(w, x, y, m) { return [U.clamp(x, m, w.w - m), U.clamp(y, m, w.h - m)]; }

  const ATTACKS = {
    slam(b) {
      const w = b.w; let t = 0, n = 0, phase = 'wind';
      const reps = 1 + (b.enraged ? 1 : 0) + Math.min(1, b.tier);
      const R = 150 + b.r * 0.55, W = 0.8;
      const begin = () => { t = 0; phase = 'wind'; w.addHazard({ type: 'circle', x: b.x, y: b.y, r: R, warn: W, dmg: b.dmg * 1.2, style: 'slam' }); MS.Audio.play('bossGrowl'); };
      begin();
      return {
        update(dt) {
          t += dt;
          if (phase === 'wind') {
            b.wind = Math.min(1, t / W);
            if (t >= W) { phase = 'hit'; t = 0; b.wind = 0; b.atkAnim = 1; }
          } else {
            if (n + 1 < reps) { const p = w.player; const a = Math.atan2(p.y - b.y, p.x - b.x); b.x += Math.cos(a) * 260 * dt; b.y += Math.sin(a) * 260 * dt; b.angle = a; }
            if (t >= 0.45) { n++; if (n < reps) begin(); else return true; }
          }
          return false;
        },
      };
    },
    charge(b) {
      const w = b.w; let t = 0, phase = 'wind', ang = 0, hit = false, hz = null, n = 0;
      const reps = 1 + (b.enraged ? 1 : 0) + (b.tier >= 1 ? 1 : 0), W = 0.75;
      const begin = () => {
        t = 0; phase = 'wind'; hit = false;
        const p = w.player; ang = Math.atan2(p.y - b.y, p.x - b.x);
        hz = w.addHazard({ type: 'line', x1: b.x, y1: b.y, x2: b.x + Math.cos(ang) * 720, y2: b.y + Math.sin(ang) * 720, w: b.r * 1.7, warn: W, dmg: 0, visual: true, style: 'charge' });
        MS.Audio.play('bossGrowl');
      };
      begin();
      return {
        update(dt) {
          t += dt; const p = w.player;
          if (phase === 'wind') {
            b.wind = t / W;
            if (t < W * 0.6) ang = U.turnTowards(ang, Math.atan2(p.y - b.y, p.x - b.x), dt * 2.2);
            hz.x1 = b.x; hz.y1 = b.y; hz.x2 = b.x + Math.cos(ang) * 720; hz.y2 = b.y + Math.sin(ang) * 720;
            b.angle = ang;
            if (t >= W) { phase = 'dash'; t = 0; b.wind = 0; MS.Audio.play('bossCharge'); }
          } else if (phase === 'dash') {
            const s = 1000;
            b.x += Math.cos(ang) * s * dt; b.y += Math.sin(ang) * s * dt;
            const out = b.x < b.r || b.y < b.r || b.x > w.w - b.r || b.y > w.h - b.r;
            [b.x, b.y] = clampIn(w, b.x, b.y, b.r);
            if (!b.flying) w.map.destroyInCircle(b.x, b.y, b.r * 0.85, o => w.onObstacleDestroyed(o));
            if (Math.random() < 0.6) w.particles.dust(b.x - Math.cos(ang) * b.r * 0.6, b.y - Math.sin(ang) * b.r * 0.6, 2, 20);
            if (!hit && p.alive && U.dist(b.x, b.y, p.x, p.y) < b.r * 0.9 + p.r) {
              if (w.hurtPlayer(b.dmg * 1.3, b.x, b.y)) { p.vx += Math.cos(ang) * 700; p.vy += Math.sin(ang) * 700; }
              hit = true;
            }
            if (t >= 0.72 || out) { phase = 'rec'; t = 0; w.addShake(out ? 0.6 : 0.3); if (out) MS.Audio.play('bossSlam'); }
          } else if (t >= 0.55) { n++; if (n < reps) begin(); else return true; }
          return false;
        },
      };
    },
    shockline(b) {
      const w = b.w, p = w.player; let t = 0, fired = false;
      const base = Math.atan2(p.y - b.y, p.x - b.x);
      const lines = b.enraged ? [-0.4, 0, 0.4] : b.tier >= 1 ? [-0.22, 0.22] : [0];
      for (const off of lines) {
        const a = base + off;
        for (let i = 0; i < 9; i++) {
          const d = b.r + 40 + i * 62;
          const [x, y] = clampIn(w, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 20);
          w.addHazard({ type: 'circle', x, y, r: 42, warn: 0.7 + i * 0.07, dmg: b.dmg * 0.9, style: 'spike' });
        }
      }
      b.angle = base;
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.65);
          if (!fired && t >= 0.65) { fired = true; b.atkAnim = 1; b.wind = 0; MS.Audio.play('bossSlam'); w.addShake(0.4); }
          return t >= 1.6;
        },
      };
    },
    rocks(b) {
      const w = b.w; let t = 0, thrown = 0;
      const count = Math.min(6, 1 + Math.floor(b.level / 2) + (b.enraged ? 1 : 0));
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.55);
          const p = w.player;
          b.angle = U.turnTowards(b.angle, Math.atan2(p.y - b.y, p.x - b.x), dt * 4);
          if (t >= 0.55 + thrown * 0.2 && thrown < count) {
            const lead = thrown === 0 ? 0.55 : 0;
            const [tx, ty] = clampIn(w, p.x + p.vx * lead + (thrown ? U.rand(-180, 180) : 0), p.y + p.vy * lead + (thrown ? U.rand(-180, 180) : 0), 40);
            w.spawnEnemyBullet({ kind: 'lob', x: b.x, y: b.y, tx, ty, dur: 1.0, arc: 170, r: 16, aoe: 80, dmg: b.dmg * 1.05, style: 'rock', color: '#8a7f70' });
            thrown++; b.atkAnim = 1; MS.Audio.play('bossThrow');
          }
          return t >= 0.55 + count * 0.2 + 0.45;
        },
      };
    },
    burst(b) {
      const w = b.w; let t = 0, fired = 0;
      const rings = 1 + (b.enraged ? 1 : 0) + (b.tier >= 1 ? 1 : 0), n = Math.min(40, 14 + b.level * 2);
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.5);
          if (fired < rings && t >= 0.5 + fired * 0.38) {
            const off = fired * Math.PI / n;
            for (let i = 0; i < n; i++) {
              const a = i / n * TAU + off;
              w.spawnEnemyBullet({ x: b.x + Math.cos(a) * b.r * 0.7, y: b.y + Math.sin(a) * b.r * 0.7, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 9, dmg: b.dmg * 0.55, life: 4, color: b.pal.shot, kind: 'orb' });
            }
            fired++; b.atkAnim = 1; MS.Audio.play('bossShoot');
            w.particles.ring(b.x, b.y, b.r * 0.5, b.r * 1.5, b.pal.shot, 0.3, 5);
          }
          return fired >= rings && t >= 0.5 + rings * 0.38 + 0.3;
        },
      };
    },
    volley(b) {
      const w = b.w; let t = 0, waves = 0;
      const W = 2 + (b.enraged ? 1 : 0), n = Math.min(11, 5 + Math.floor(b.level / 2));
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.45);
          const p = w.player;
          const base = Math.atan2(p.y - b.y, p.x - b.x);
          b.angle = U.turnTowards(b.angle, base, dt * 5);
          if (waves < W && t >= 0.45 + waves * 0.32) {
            for (let i = 0; i < n; i++) {
              const a = base + (i / (n - 1) - 0.5) * 0.8;
              w.spawnEnemyBullet({ x: b.x + Math.cos(a) * b.r * 0.8, y: b.y + Math.sin(a) * b.r * 0.8, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 8, dmg: b.dmg * 0.5, life: 3, color: b.pal.shot, kind: 'acid' });
            }
            waves++; b.atkAnim = 1; MS.Audio.play('spit');
          }
          return waves >= W && t >= 0.45 + W * 0.32 + 0.25;
        },
      };
    },
    pools(b) {
      const w = b.w; let t = 0, thrown = false;
      const count = Math.min(8, 3 + Math.floor(b.level / 2));
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.6);
          if (!thrown && t >= 0.6) {
            thrown = true; b.atkAnim = 1; MS.Audio.play('spit');
            const p = w.player;
            for (let i = 0; i < count; i++) {
              const ox = i === 0 ? p.vx * 0.5 : U.rand(-230, 230), oy = i === 0 ? p.vy * 0.5 : U.rand(-230, 230);
              const [tx, ty] = clampIn(w, p.x + ox, p.y + oy, 40);
              w.spawnEnemyBullet({ kind: 'lob', x: b.x, y: b.y, tx, ty, dur: 0.9 + i * 0.08, arc: 140, r: 12, aoe: 0, pool: { r: 72, dur: 7, dps: b.dmg * 0.6 }, style: 'goo', color: b.pal.shot });
            }
          }
          return t >= 1.4;
        },
      };
    },
    summon(b) {
      const w = b.w; let t = 0, done = false;
      return {
        update(dt) {
          t += dt; b.wind = Math.min(1, t / 0.8);
          if (!done && t >= 0.8) {
            done = true;
            const types = b.def.minions || ['walker'];
            const n = Math.min(8, 3 + Math.floor(b.level / 2));
            for (let i = 0; i < n; i++) {
              const a = i / n * TAU + Math.random() * 0.4;
              const [x, y] = clampIn(w, b.x + Math.cos(a) * (b.r + 55), b.y + Math.sin(a) * (b.r + 55), 40);
              const type = U.pick(types);
              if (MS.ENEMIES[type].flying || w.map.isFree(x, y, MS.ENEMIES[type].r)) {
                w.spawnEnemy(type, x, y);
                w.particles.dust(x, y, 6, 18);
              }
            }
            MS.Audio.play('bossRoar'); b.atkAnim = 1;
            w.particles.ring(b.x, b.y, b.r, b.r * 2.4, b.pal.shot, 0.5, 6);
          }
          return t >= 1.35;
        },
      };
    },
    dive(b) {
      const w = b.w; let t = 0, phase = 'up', tx = 0, ty = 0;
      return {
        update(dt) {
          t += dt; const p = w.player;
          if (phase === 'up') {
            b.z = U.lerp(30, 260, U.easeOutCubic(Math.min(1, t / 0.6)));
            if (t >= 0.6) { phase = 'track'; t = 0; MS.Audio.play('bossGrowl'); }
          } else if (phase === 'track') {
            const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, 540 * dt);
            b.x += dx / d * s; b.y += dy / d * s; b.angle = U.turnTowards(b.angle, Math.atan2(dy, dx), dt * 6);
            if (t >= 1.0) {
              phase = 'mark'; t = 0; tx = p.x; ty = p.y;
              w.addHazard({ type: 'circle', x: tx, y: ty, r: 150, warn: 0.72, dmg: b.dmg * 1.4, style: 'slam' });
            }
          } else if (phase === 'mark') {
            b.x = U.lerp(b.x, tx, Math.min(1, dt * 6)); b.y = U.lerp(b.y, ty, Math.min(1, dt * 6));
            if (t >= 0.55) b.z = U.lerp(260, 0, Math.min(1, (t - 0.55) / 0.17));
            if (t >= 0.72) { phase = 'land'; t = 0; b.z = 0; b.atkAnim = 1; }
          } else {
            b.z = U.lerp(0, 30, Math.min(1, t / 0.6));
            if (t >= 0.6) return true;
          }
          return false;
        },
      };
    },
    tentacles(b) {
      const w = b.w, p = w.player; let t = 0;
      const base = Math.atan2(p.y - b.y, p.x - b.x);
      const n = 5 + (b.enraged ? 2 : 0) + Math.min(2, b.tier), L = 560;
      for (let i = 0; i < n; i++) {
        const a = base + (i === 0 ? 0 : i / n * TAU);
        w.addHazard({ type: 'line', x1: b.x + Math.cos(a) * b.r * 0.6, y1: b.y + Math.sin(a) * b.r * 0.6, x2: b.x + Math.cos(a) * L, y2: b.y + Math.sin(a) * L, w: 46, warn: 0.85 + i * 0.1, dmg: b.dmg, style: 'tentacle', color: b.pal.skin || b.pal.energy });
      }
      b.angle = base;
      MS.Audio.play('bossGrowl');
      return {
        update(dt) { t += dt; b.wind = Math.min(1, t / 0.85); if (t > 0.85) b.atkAnim = 1; return t >= 0.85 + n * 0.1 + 0.4; },
      };
    },
    spiral(b) {
      const w = b.w; let t = 0, ft = 0, ang = Math.random() * TAU;
      const arms = 2 + (b.enraged ? 1 : 0) + Math.min(2, b.tier), dur = 2.4;
      return {
        update(dt) {
          t += dt; b.wind = 0.6;
          if (t < 0.45) return false;
          ft -= dt; ang += dt * 2.3;
          if (ft <= 0) {
            ft = 0.09;
            for (let k = 0; k < arms; k++) {
              const a = ang + k * TAU / arms;
              w.spawnEnemyBullet({ x: b.x + Math.cos(a) * b.r * 0.6, y: b.y + Math.sin(a) * b.r * 0.6, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, r: 8, dmg: b.dmg * 0.45, life: 4, color: b.pal.shot, kind: 'orb' });
            }
            MS.Audio.play('bossShootSoft');
          }
          return t >= 0.45 + dur;
        },
      };
    },
  };

  /* ======================= ÇİZİMLER (R=64 tabanlı yerel koordinat) ======================= */
  const DRAW = {
    behemoth(ctx, b, p, t) {
      const sw = Math.sin(b.anim * 2.4), wu = b.wind, at = b.atkAnim;
      ctx.fillStyle = p.dark; ell(ctx, -14 + sw * 12, -32, 15, 10); ctx.fill(); ell(ctx, -14 - sw * 12, 32, 15, 10); ctx.fill();
      const ax = 36 - wu * 34 + at * 22;
      ctx.lineCap = 'round';
      ctx.strokeStyle = p.muscle; ctx.lineWidth = 17;
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(ax * 0.6, -64, ax, -54 - wu * 8); ctx.stroke();
      ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(0, 42); ctx.quadraticCurveTo(ax * 0.6, 68, ax + 4, 58 + wu * 8); ctx.stroke();
      ctx.strokeStyle = p.flesh; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(ax * 0.6, -64, ax, -54 - wu * 8); ctx.stroke();
      ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(0, 42); ctx.quadraticCurveTo(ax * 0.6, 68, ax + 4, 58 + wu * 8); ctx.stroke();
      ctx.fillStyle = p.flesh; circ(ctx, ax, -54 - wu * 8, 15); ctx.fill();
      ctx.fillStyle = p.bone;
      for (let k = -1; k <= 1; k++) { const y = -54 - wu * 8 + k * 7; tri(ctx, ax + 10, y - 3, ax + 22, y, ax + 10, y + 3); ctx.fill(); }
      ctx.fillStyle = p.muscle; circ(ctx, ax + 4, 58 + wu * 8, 25); ctx.fill();
      ctx.fillStyle = p.flesh; circ(ctx, ax + 4, 58 + wu * 8, 21); ctx.fill();
      ctx.fillStyle = p.bone;
      for (let k = 0; k < 5; k++) {
        const a = -1.2 + k * 0.6, cx = ax + 4 + Math.cos(a) * 22, cy = 58 + wu * 8 + Math.sin(a) * 22;
        tri(ctx, cx + Math.cos(a + 1.4) * 4, cy + Math.sin(a + 1.4) * 4, cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, cx + Math.cos(a - 1.4) * 4, cy + Math.sin(a - 1.4) * 4); ctx.fill();
      }
      ctx.fillStyle = p.dark; ell(ctx, -6, 0, 47, 51); ctx.fill();
      ctx.fillStyle = p.flesh; ell(ctx, -6, 0, 44, 48); ctx.fill();
      ctx.strokeStyle = p.muscle; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-6, 0, 38 - i * 6, 42 - i * 6, 0, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke(); }
      for (const tm of [[-24, -24, 9], [-30, 18, 7], [-10, 30, 6], [4, -30, 5]]) {
        ctx.fillStyle = p.tumor; circ(ctx, tm[0], tm[1], tm[2] + Math.sin(t * 3 + tm[0]) * 0.8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.2)'; circ(ctx, tm[0] - 2, tm[1] - 2, tm[2] * 0.35); ctx.fill();
      }
      ctx.fillStyle = p.bone;
      for (let i = 0; i < 6; i++) { const x = -48 + i * 11; tri(ctx, x + 8, 0, x - 3, -6, x - 3, 6); ctx.fill(); }
      ctx.fillStyle = p.dark; ell(ctx, 34, 0, 19, 23); ctx.fill();
      ctx.fillStyle = p.flesh; ell(ctx, 35, 0, 16, 20); ctx.fill();
      const jaw = 4 + at * 6 + Math.sin(t * 3) * 1.5;
      ctx.fillStyle = p.mouth; ell(ctx, 47, 0, 5 + jaw * 0.45, 9 + jaw * 0.35); ctx.fill();
      ctx.fillStyle = p.bone;
      for (let k = -2; k <= 2; k++) { tri(ctx, 44, k * 3.5 - 1.5, 49, k * 3.5, 44, k * 3.5 + 1.5); ctx.fill(); }
      ctx.fillStyle = p.eye;
      for (const e of [[40, -10], [40, 10], [33, -14], [33, 14]]) { circ(ctx, e[0], e[1], 3.2); ctx.fill(); }
    },
    colossus(ctx, b, p, t) {
      const sw = Math.sin(b.anim * 1.8), wu = b.wind, at = b.atkAnim, hpR = b.hp / b.maxHp;
      ctx.fillStyle = p.dark;
      U.roundRect(ctx, -30 + sw * 10, -46, 32, 18, 5); ctx.fill(); U.roundRect(ctx, -30 - sw * 10, 28, 32, 18, 5); ctx.fill();
      const ax = 34 - wu * 30 + at * 26;
      ctx.lineCap = 'round';
      for (const sy of [-1, 1]) {
        ctx.strokeStyle = p.dark; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, sy * 40); ctx.lineTo(ax - 12, sy * (54 + wu * 6)); ctx.stroke();
        const fy = sy * (54 + wu * 6);
        ctx.fillStyle = p.stone; U.roundRect(ctx, ax - 17, fy - 17, 34, 34, 7); ctx.fill();
        ctx.strokeStyle = p.dark; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = p.glow; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5);
        ctx.beginPath(); ctx.moveTo(ax - 10, fy - 8); ctx.lineTo(ax - 2, fy); ctx.lineTo(ax + 8, fy - 4); ctx.moveTo(ax - 2, fy); ctx.lineTo(ax, fy + 10); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = p.dark; ell(ctx, -4, 0, 50, 52); ctx.fill();
      ctx.globalAlpha = 0.45 + 0.3 * Math.sin(t * 4);
      ctx.fillStyle = p.glow; ell(ctx, -4, 0, 42, 44); ctx.fill();
      ctx.globalAlpha = 1;
      const plates = [[-48, -28, 24, 56], [-22, -42, 24, 84], [3, -34, 22, 68], [-34, -52, 40, 15], [-34, 37, 40, 15], [-46, -46, 14, 14], [-46, 32, 14, 14]];
      const n = Math.max(3, Math.ceil(plates.length * (0.3 + 0.7 * hpR)));
      for (let i = 0; i < n; i++) {
        const [x, y, w, h] = plates[i];
        U.roundRect(ctx, x, y, w, h, 5); ctx.fillStyle = p.plate; ctx.fill();
        ctx.strokeStyle = p.dark; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = p.plateLight; ctx.fillRect(x + 3, y + 3, w - 6, 3);
        ctx.fillStyle = p.dark; circ(ctx, x + 4, y + h - 4, 1.6); ctx.fill(); circ(ctx, x + w - 4, y + h - 4, 1.6); ctx.fill();
      }
      for (const sy of [-1, 1]) {
        ctx.fillStyle = p.plate; circ(ctx, 6, sy * 42, 17); ctx.fill();
        ctx.strokeStyle = p.dark; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = p.plateLight; circ(ctx, 9, sy * 39, 6); ctx.fill();
        ctx.fillStyle = p.plateLight; tri(ctx, -2, sy * 52, 10, sy * 54, 2, sy * 66); ctx.fill();
      }
      U.roundRect(ctx, 22, -18, 30, 36, 8); ctx.fillStyle = p.plate; ctx.fill(); ctx.strokeStyle = p.dark; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = p.glow; ctx.fillRect(43, -12, 5, 24);
      ctx.fillStyle = p.eye; ctx.fillRect(44, -6, 3, 12);
    },
    plague(ctx, b, p, t) {
      const ph = b.anim * 3, wu = b.wind;
      ctx.globalAlpha = 0.1 + 0.05 * Math.sin(t * 3);
      ctx.fillStyle = p.glow; circ(ctx, -10, 0, 92); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) for (const sy of [-1, 1]) {
        const bx = 14 - i * 16, k = Math.sin(ph + i * 1.3 + (sy > 0 ? Math.PI : 0)) * 8;
        ctx.beginPath(); ctx.moveTo(bx, sy * 18); ctx.lineTo(bx + 10 + k, sy * 56); ctx.lineTo(bx + 22 + k * 1.4, sy * 78);
        ctx.strokeStyle = p.dark; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = p.skin; ctx.lineWidth = 4.5; ctx.stroke();
      }
      ctx.fillStyle = p.body; ell(ctx, -34, 0, 42 + wu * 5, 38 + wu * 5); ctx.fill();
      ctx.strokeStyle = p.dark; ctx.lineWidth = 3; ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-34, 0, 34 - i * 8, 32 - i * 7, 0, Math.PI - 1, Math.PI + 1); ctx.stroke(); }
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + 1.4, rr = 22 + (k % 3) * 6, x = -34 + Math.cos(a) * rr, y = Math.sin(a) * rr;
        const s = 6 + 2 * Math.sin(t * 4 + k) + wu * 2;
        ctx.fillStyle = p.glow; ctx.globalAlpha = 0.85; circ(ctx, x, y, s); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,0.6)'; circ(ctx, x - s * 0.3, y - s * 0.3, s * 0.3); ctx.fill();
      }
      ctx.fillStyle = p.skin; ell(ctx, 8, 0, 24, 22); ctx.fill();
      ctx.fillStyle = p.body; ell(ctx, 32, 0, 15, 17); ctx.fill();
      const o = 4 + b.atkAnim * 9 + Math.sin(t * 5) * 2;
      ctx.strokeStyle = p.dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(40, -8); ctx.quadraticCurveTo(54, -10 - o, 58, -2); ctx.moveTo(40, 8); ctx.quadraticCurveTo(54, 10 + o, 58, 2); ctx.stroke();
      ctx.fillStyle = p.glow; circ(ctx, 50, Math.sin(t * 2) * 3, 2.5 + Math.sin(t * 6) * 0.8); ctx.fill();
      ctx.fillStyle = p.eye;
      for (const e of [[36, -6], [36, 6], [40, -2.5], [40, 2.5], [31, -10], [31, 10]]) { circ(ctx, e[0], e[1], 2.5); ctx.fill(); }
    },
    skyterror(ctx, b, p, t) {
      const flap = Math.sin(t * 7 + b.seed), s = (b.z > 120 ? 0.95 : 0.78 + 0.22 * flap);
      ctx.lineCap = 'round';
      ctx.strokeStyle = p.body; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-28, 0);
      for (let i = 1; i <= 8; i++) ctx.lineTo(-28 - i * 9, Math.sin(t * 3 + i * 0.6) * i * 1.6);
      ctx.stroke();
      const ty = Math.sin(t * 3 + 8 * 0.6) * 8 * 1.6;
      ctx.fillStyle = p.bone; tri(ctx, -104, ty, -94, ty - 7, -94, ty + 7); ctx.fill();
      for (const sy of [-1, 1]) {
        ctx.save(); ctx.scale(1, sy);
        ctx.fillStyle = p.wing;
        ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(22, 52 * s); ctx.lineTo(4, 128 * s);
        ctx.quadraticCurveTo(-6, 100 * s, -20, 104 * s); ctx.quadraticCurveTo(-24, 86 * s, -40, 90 * s);
        ctx.quadraticCurveTo(-38, 66 * s, -52, 64 * s); ctx.lineTo(-22, 14); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = p.bone; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(22, 52 * s); ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const tp of [[4, 128], [-20, 104], [-40, 90], [-52, 64]]) { ctx.moveTo(22, 52 * s); ctx.lineTo(tp[0], tp[1] * s); }
        ctx.stroke();
        ctx.fillStyle = p.bone; tri(ctx, 22, 52 * s - 4, 30, 52 * s - 10, 24, 52 * s + 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = p.body; ell(ctx, -4, 0, 30, 17); ctx.fill();
      ctx.fillStyle = p.bone;
      for (let i = 0; i < 5; i++) { const x = -26 + i * 10; tri(ctx, x + 6, 0, x - 2, -3, x - 2, 3); ctx.fill(); }
      ctx.fillStyle = p.body; ell(ctx, 30, 0, 15, 11); ctx.fill();
      ctx.fillStyle = p.bone;
      tri(ctx, 26, -8, 12, -22, 30, -4); ctx.fill(); tri(ctx, 26, 8, 12, 22, 30, 4); ctx.fill();
      const jaw = 2 + b.atkAnim * 6;
      ctx.fillStyle = p.dark; tri(ctx, 38, -jaw, 50, 0, 38, jaw); ctx.fill();
      ctx.fillStyle = p.eye; circ(ctx, 35, -5, 2.6); ctx.fill(); circ(ctx, 35, 5, 2.6); ctx.fill();
    },
    hydra(ctx, b, p, t) {
      const n = 8, wu = b.wind;
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const base = i / n * TAU + Math.sin(t * 0.8 + i) * 0.12;
        const len = 86 + wu * 24 + Math.sin(t * 2 + i * 1.7) * 6;
        ctx.save(); ctx.rotate(base);
        let px = 30, py = 0;
        const segs = 8;
        for (let s = 1; s <= segs; s++) {
          const k = s / segs, x = 30 + k * len, y = Math.sin(t * 3 + i * 1.3 + k * 4) * 11 * k, lw = 15 * (1 - k) + 2.5;
          ctx.strokeStyle = s % 2 ? p.skin : p.body; ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
          if (s % 2 === 0 && s < segs) { ctx.fillStyle = p.sucker; circ(ctx, x, y + lw * 0.22, lw * 0.18); ctx.fill(); }
          px = x; py = y;
        }
        ctx.restore();
      }
      ctx.fillStyle = p.dark; circ(ctx, 0, 0, 48); ctx.fill();
      ctx.fillStyle = p.body; circ(ctx, 0, 0, 45); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (const s of [[-20, -14, 7], [-12, 22, 6], [16, -24, 5], [-28, 6, 4]]) { circ(ctx, s[0], s[1], s[2]); ctx.fill(); }
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU + 0.5, ex = Math.cos(a) * 30, ey = Math.sin(a) * 30;
        ctx.fillStyle = '#0d0d10'; circ(ctx, ex, ey, 6); ctx.fill();
        ctx.fillStyle = p.eye; circ(ctx, ex, ey, 4); ctx.fill();
        ctx.fillStyle = '#0d0d10'; ctx.fillRect(ex - 0.8, ey - 3, 1.6, 6);
      }
      const open = 13 + b.atkAnim * 5;
      ctx.fillStyle = p.dark; circ(ctx, 0, 0, open); ctx.fill();
      ctx.fillStyle = p.bone;
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU + t * 0.5, x = Math.cos(a) * open, y = Math.sin(a) * open;
        tri(ctx, x + Math.cos(a + 1.6) * 3, y + Math.sin(a + 1.6) * 3, x - Math.cos(a) * 7, y - Math.sin(a) * 7, x + Math.cos(a - 1.6) * 3, y + Math.sin(a - 1.6) * 3); ctx.fill();
      }
    },
    apex(ctx, b, p, t) {
      const sw = Math.sin(b.anim * 3), wu = b.wind, at = b.atkAnim, en = b.enraged ? 1 : 0.55;
      ctx.strokeStyle = p.energy; ctx.lineWidth = 2;
      ctx.globalAlpha = Math.max(0, 0.22 * en + 0.1 * Math.sin(t * 6));
      ctx.beginPath();
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + t * 0.6; ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.lineTo(Math.cos(a) * (76 + Math.sin(t * 9 + k) * 6), Math.sin(a) * (76 + Math.sin(t * 9 + k) * 6)); }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.dark; ell(ctx, -16 + sw * 12, -26, 13, 8); ctx.fill(); ell(ctx, -16 - sw * 12, 26, 13, 8); ctx.fill();
      ctx.lineCap = 'round';
      for (const sy of [-1, 1]) {
        const ex = 24 - wu * 16 + at * 18, ey = sy * 46;
        ctx.strokeStyle = p.skin; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(4, sy * 24); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = p.blade; ctx.beginPath(); ctx.moveTo(ex, ey - sy * 3); ctx.quadraticCurveTo(ex + 30, ey + sy * 4, ex + 44 + at * 10, ey - sy * 16); ctx.quadraticCurveTo(ex + 24, ey - sy * 4, ex, ey + sy * 3); ctx.closePath(); ctx.fill();
        const ux = 30 - wu * 10 + at * 10, uy = sy * 32;
        ctx.strokeStyle = p.skin; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(14, sy * 18); ctx.lineTo(ux, uy); ctx.stroke();
        ctx.fillStyle = p.blade; ctx.beginPath(); ctx.moveTo(ux, uy); ctx.quadraticCurveTo(ux + 18, uy - sy * 2, ux + 30, uy - sy * 16); ctx.lineTo(ux + 4, uy - sy * 4); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = p.skin;
      for (let i = 0; i < 4; i++) { tri(ctx, -40 - i * 9, -3, -54 - i * 9, Math.sin(t * 4 + i) * 4, -40 - i * 9, 3); ctx.fill(); }
      ctx.fillStyle = p.body;
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-30, -28); ctx.lineTo(0, -34); ctx.lineTo(28, -20); ctx.lineTo(38, 0); ctx.lineTo(28, 20); ctx.lineTo(0, 34); ctx.lineTo(-30, 28); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = p.skin; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = p.energy; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.55 + 0.45 * en * (0.7 + 0.3 * Math.sin(t * 8));
      ctx.beginPath();
      ctx.moveTo(-36, 0); ctx.lineTo(26, 0);
      ctx.moveTo(-22, -20); ctx.lineTo(-4, -6); ctx.lineTo(12, -16);
      ctx.moveTo(-22, 20); ctx.lineTo(-4, 6); ctx.lineTo(12, 16);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.skin;
      ctx.beginPath(); ctx.moveTo(24, -13); ctx.lineTo(54, 0); ctx.lineTo(24, 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.blade;
      tri(ctx, 26, -11, 14, -26, 32, -9); ctx.fill(); tri(ctx, 26, 11, 14, 26, 32, 9); ctx.fill(); tri(ctx, 22, -4, 10, 0, 22, 4); ctx.fill();
      ctx.fillStyle = p.eye;
      for (const e of [[34, -5], [40, -3.5], [46, -2], [34, 5], [40, 3.5], [46, 2]]) { circ(ctx, e[0], e[1], 1.9); ctx.fill(); }
    },
  };

  /* ======================= BOSS SINIFI ======================= */
  class Boss {
    constructor(world, level, x, y) {
      const info = MS.bossInfo(level), d = info.def;
      this.w = world; this.def = d; this.level = level; this.tier = info.tier; this.name = info.name; this.title = info.title;
      this.isBoss = true; this.x = x; this.y = y; this.seed = Math.random() * 10;
      this.r = d.r * (1 + Math.min(0.25, this.tier * 0.08));
      this.maxHp = d.hp * (1 + 0.55 * (level - 1)) * (1 + this.tier * 0.25); this.hp = this.maxHp;
      this.speed = d.speed * Math.min(1.5, 1 + 0.04 * (level - 1));
      this.dmg = d.dmg * (1 + 0.12 * (level - 1));
      this.cdMul = Math.max(0.45, 1 - 0.055 * (level - 1));
      this.armor = d.armor || 0; this.flying = !!d.flying; this.mass = 50;
      this.attacks = d.attacks.slice();
      if (this.tier >= 1) for (const ex of d.evolved || []) if (!this.attacks.includes(ex)) this.attacks.push(ex);
      this.pal = d.pal[Math.min(this.tier, d.pal.length - 1)];
      this.angle = Math.atan2(world.player.y - y, world.player.x - x);
      this.anim = 0; this.hitFlash = 0; this.lastFlash = 0;
      this.state = 'intro'; this.introT = 1.8; this.scale = 0.2; this.alive = true; this.dying = 0; this.deathFx = 0; this.invuln = true;
      this.atkCd = 1.2; this.atk = null; this.lastAtk = null; this.contactCd = 0; this.enraged = false;
      this.wind = 0; this.atkAnim = 0; this.z = this.flying ? 30 : 0; this.kx = 0; this.ky = 0; this.trailT = 0;
      this.burn = 0; this.burnDmg = 0; this.burnTick = 0;
    }

    update(dt) {
      const w = this.w, p = w.player;
      this.anim += dt; this.hitFlash -= dt; this.contactCd -= dt;
      this.atkAnim = Math.max(0, this.atkAnim - dt * 2.5);
      if (this.burn > 0) {
        this.burn -= dt; this.burnTick -= dt;
        if (this.burnTick <= 0) { this.burnTick = 0.25; w.particles.flame(this.x + U.rand(-30, 30), this.y + U.rand(-30, 30)); w.damageEnemy(this, this.burnDmg, { burn: true }); }
      }
      if (this.dying > 0) return;
      if (this.state === 'intro') {
        this.introT -= dt;
        const k = 1 - Math.max(0, this.introT) / 1.8;
        this.scale = 0.2 + 0.8 * U.easeOutBack(Math.min(1, k * 1.2));
        if (Math.random() < 0.4) w.particles.dust(this.x + U.rand(-this.r, this.r), this.y + U.rand(-this.r, this.r), 1, 30);
        if (this.introT <= 0) { this.state = 'chase'; this.invuln = false; this.scale = 1; }
        this.angle = U.turnTowards(this.angle, Math.atan2(p.y - this.y, p.x - this.x), dt * 3);
        return;
      }
      if (!this.enraged && this.hp < this.maxHp * 0.4) {
        this.enraged = true; this.speed *= 1.25; this.cdMul *= 0.72;
        MS.Audio.play('bossRoar');
        w.ui('announce', 'BOSS ÖFKELENDİ!', 'Saldırıları hızlanıyor', '#ff3b30', 1.6);
        w.addShake(0.5);
        w.particles.ring(this.x, this.y, this.r, this.r * 2.6, '#ff3b30', 0.6, 8);
      }
      const dx = p.x - this.x, dy = p.y - this.y, dist = Math.hypot(dx, dy) || 1;
      if (this.atk) {
        if (this.atk.update(dt)) { this.atk = null; this.state = 'chase'; this.atkCd = U.rand(1.3, 2.2) * this.cdMul; this.wind = 0; }
      } else {
        const spd = this.speed * (dist < this.r + 70 ? 0.45 : 1);
        this.x += (dx / dist * spd) * dt; this.y += (dy / dist * spd) * dt;
        this.anim += dt * spd / 90;
        this.angle = U.turnTowards(this.angle, Math.atan2(dy, dx), dt * 3.5);
        this.atkCd -= dt;
        if (this.atkCd <= 0 && dist < 1000 && p.alive) this.startAttack(dist);
      }
      this.x = U.clamp(this.x, this.r, w.w - this.r); this.y = U.clamp(this.y, this.r, w.h - this.r);
      if (!this.flying) w.map.destroyInCircle(this.x, this.y, this.r * 0.8, o => w.onObstacleDestroyed(o));
      if (p.alive && this.z < 60 && dist < this.r * 0.85 + p.r && this.contactCd <= 0) {
        this.contactCd = 0.9;
        if (w.hurtPlayer(this.dmg * 0.7, this.x, this.y)) { p.vx += dx / dist * 520; p.vy += dy / dist * 520; }
      }
      if (this.def.trail) {
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.65;
          w.addHazard({ type: 'pool', x: this.x - Math.cos(this.angle) * this.r * 0.7, y: this.y - Math.sin(this.angle) * this.r * 0.7, r: 40, dur: 4, dps: this.dmg * 0.35, color: this.pal.glow });
        }
      }
      if (this.flying && !(this.atk && this.lastAtk === 'dive')) this.z = 30 + Math.sin(this.anim * 2) * 6;
    }

    startAttack(dist) {
      const opts = this.attacks.map(n => {
        let wgt = 1;
        if (n === 'slam') wgt = dist < 300 ? 3 : 0.25;
        if (n === 'charge') wgt = dist > 220 ? 1.6 : 0.4;
        if (n === 'summon') wgt = this.w.enemies.length > this.w.maxAliveNow() * 0.8 ? 0.05 : 0.8;
        if (n === this.lastAtk) wgt *= 0.25;
        return { item: n, w: wgt };
      });
      const name = U.weighted(opts);
      this.lastAtk = name;
      this.atk = ATTACKS[name](this);
      this.state = 'attack';
    }

    draw(ctx, t) {
      const p = this.hitFlash > 0 ? MS.FLASH : this.pal;
      const z = this.z || 0;
      let sc = this.scale;
      ctx.save();
      ctx.translate(this.x, this.y);
      if (this.dying > 0) { const k = 1 - this.dying / 2.4; ctx.translate(U.rand(-4, 4) * k, U.rand(-4, 4) * k); }
      const shS = this.flying ? Math.max(0.45, 1 - z / 420) : 1;
      ctx.fillStyle = this.flying ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.4)';
      ell(ctx, 8 + z * 0.25, 12 + z * 0.4, this.r * 1.05 * shS * sc, this.r * 0.85 * shS * sc); ctx.fill();
      if (this.enraged && this.dying <= 0) {
        ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 10);
        ctx.drawImage(MS.glowSprite('#ff2a1a'), -this.r * 1.5, -this.r * 1.5 - z * 0.5, this.r * 3, this.r * 3);
        ctx.globalAlpha = 1;
      }
      ctx.translate(0, -z * 0.5);
      const zs = 1 + z / 520;
      ctx.rotate(this.angle);
      const k = sc * zs * this.r / 64;
      ctx.scale(k, k);
      if (this.state === 'intro') ctx.globalAlpha = Math.min(1, 0.3 + (1 - this.introT / 1.8));
      if (this.dying > 0) ctx.globalAlpha = Math.min(1, this.dying / 0.5);
      DRAW[this.def.id](ctx, this, p, t);
      ctx.restore();
    }
  }

  MS.Boss = Boss;
})(window.MS);
