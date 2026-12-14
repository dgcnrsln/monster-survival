/* Monster Survival — prosedürel karakter çizimleri (oyuncu, canavarlar, droplar) */
(function (MS) {
  'use strict';
  const U = MS.U, TAU = U.TAU;
  const ell = U.ell, circ = U.circ, tri = U.tri;
  // İsabet anında tüm renkleri beyaza çeviren palet
  const FLASH = new Proxy({}, { get: () => '#ffffff' });
  MS.FLASH = FLASH;

  /* ================= CANAVARLAR (yerel koordinat: yüz +x yönünde) ================= */
  const E = {};

  E.walker = function (ctx, e, p) {
    const sw = Math.sin(e.anim), at = e.atkAnim;
    ctx.fillStyle = p.dark;
    ell(ctx, -3 + sw * 7, -7, 5, 3.5); ctx.fill();
    ell(ctx, -3 - sw * 7, 7, 5, 3.5); ctx.fill();
    ctx.lineCap = 'round'; ctx.strokeStyle = p.skin; ctx.lineWidth = 4.5;
    const reach = 15 + at * 8;
    ctx.beginPath(); ctx.moveTo(1, -10); ctx.quadraticCurveTo(8, -15, reach - sw * 3, -9 + at * 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1, 10); ctx.quadraticCurveTo(8, 15, reach + sw * 3, 9 - at * 3); ctx.stroke();
    ctx.strokeStyle = p.dark; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const sy of [-1, 1]) {
      const hx = reach + (sy < 0 ? -sw : sw) * 3, hy = sy * (9 - at * 3);
      for (let k = -1; k <= 1; k++) { ctx.moveTo(hx + 1, hy + k * 1.6); ctx.lineTo(hx + 5, hy + k * 2.6); }
    }
    ctx.stroke();
    ctx.fillStyle = p.body; ell(ctx, -2, 0, 10, 13); ctx.fill();
    ctx.fillStyle = p.cloth;
    ctx.beginPath(); ctx.moveTo(-11, -6); ctx.lineTo(-3, -12); ctx.lineTo(1, -5); ctx.lineTo(-4, 3); ctx.lineTo(-7, 0); ctx.lineTo(-11, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = p.dark; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(3, 0);
    for (let i = 0; i < 3; i++) { ctx.moveTo(-7 + i * 4, 1); ctx.lineTo(-8 + i * 4, 8); }
    ctx.stroke();
    ctx.fillStyle = p.skin; circ(ctx, 6, Math.sin(e.anim * 0.5) * 1.2, 7.5); ctx.fill();
    ctx.fillStyle = p.dark; ell(ctx, 10.5, 0, 2.6, 4 + at * 1.5); ctx.fill();
    ctx.fillStyle = p.eye; circ(ctx, 8.8, -3.2, 1.8); ctx.fill(); circ(ctx, 8.8, 3.2, 1.8); ctx.fill();
  };

  E.runner = function (ctx, e, p, t) {
    const ph = e.anim * 1.6, at = e.atkAnim;
    ctx.strokeStyle = p.dark; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [lx, phase] of [[6, 0], [-6, Math.PI]]) {
      for (const sy of [-1, 1]) {
        const k = Math.sin(ph + phase + (sy > 0 ? Math.PI / 2 : 0)) * 5;
        ctx.moveTo(lx, sy * 4); ctx.lineTo(lx + 3 + k, sy * 11); ctx.lineTo(lx + 8 + k, sy * 15);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = p.body; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-16, Math.sin(ph) * 5, -23, Math.sin(ph + 1) * 6); ctx.stroke();
    ctx.fillStyle = p.body; ell(ctx, 0, 0, 13, 7); ctx.fill();
    ctx.fillStyle = p.skin; ell(ctx, 1, 0, 9, 3.8); ctx.fill();
    ctx.fillStyle = p.spike;
    for (let i = 0; i < 5; i++) { const x = -9 + i * 4; tri(ctx, x + 2, 0, x - 4, -2.2, x - 4, 2.2); ctx.fill(); }
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(10, -5); ctx.lineTo(19, -2.5); ctx.lineTo(19, 2.5); ctx.lineTo(10, 5); ctx.closePath(); ctx.fill();
    const o = 2 + at * 4 + Math.sin(t * 20 + e.seed) * 0.6;
    ctx.strokeStyle = p.spike; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(18, -2); ctx.quadraticCurveTo(23, -2 - o, 26, -o * 0.3); ctx.moveTo(18, 2); ctx.quadraticCurveTo(23, 2 + o, 26, o * 0.3); ctx.stroke();
    ctx.fillStyle = p.eye; circ(ctx, 14, -3, 1.5); ctx.fill(); circ(ctx, 14, 3, 1.5); ctx.fill();
  };

  E.brute = function (ctx, e, p) {
    const sw = Math.sin(e.anim * 0.8), at = e.atkAnim;
    ctx.fillStyle = p.dark;
    ell(ctx, -5 + sw * 8, -13, 9, 6.5); ctx.fill();
    ell(ctx, -5 - sw * 8, 13, 9, 6.5); ctx.fill();
    const fx = 15 + at * 12;
    ctx.strokeStyle = p.skin; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2, -19); ctx.lineTo(fx - sw * 4, -21); ctx.moveTo(2, 19); ctx.lineTo(fx + sw * 4, 21); ctx.stroke();
    for (const sy of [-1, 1]) {
      const x = fx + (sy < 0 ? -sw : sw) * 4, y = sy * 21;
      ctx.fillStyle = p.skin; circ(ctx, x, y, 8.5); ctx.fill();
      ctx.fillStyle = p.armor; circ(ctx, x - 2, y, 6); ctx.fill();
      ctx.fillStyle = p.armorLight; tri(ctx, x + 4, y - 4, x + 10, y - 2, x + 4, y); ctx.fill(); tri(ctx, x + 4, y + 4, x + 10, y + 2, x + 4, y); ctx.fill();
    }
    ctx.fillStyle = p.body; ell(ctx, -2, 0, 18, 24); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const x = -14 + i * 7, ry = 21 - i * 2.5;
      ctx.fillStyle = p.armor; ell(ctx, x, 0, 7.5, ry); ctx.fill();
      ctx.strokeStyle = p.dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = p.armorLight; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x + 1.5, 0, 5, ry - 3, 0, -1.1, 1.1); ctx.stroke();
    }
    for (const sy of [-1, 1]) {
      ctx.fillStyle = p.armor; circ(ctx, 3, sy * 18, 10); ctx.fill();
      ctx.strokeStyle = p.dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = p.armorLight; circ(ctx, 5, sy * 16, 3.5); ctx.fill();
      tri(ctx, -2, sy * 25, 4, sy * 27, 1, sy * 34); ctx.fill();
    }
    if (e.hp < e.maxHp * 0.5) {
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-12, -2); ctx.lineTo(-15, 6); ctx.moveTo(-6, 10); ctx.lineTo(-2, 4); ctx.stroke();
    }
    ctx.fillStyle = p.skin; circ(ctx, 13, 0, 7.5); ctx.fill();
    ctx.fillStyle = p.armorLight; tri(ctx, 12, -6, 20, -11, 16, -4); ctx.fill(); tri(ctx, 12, 6, 20, 11, 16, 4); ctx.fill();
    ctx.fillStyle = p.eye; circ(ctx, 17.5, -2.6, 1.9); ctx.fill(); circ(ctx, 17.5, 2.6, 1.9); ctx.fill();
  };

  E.flyer = function (ctx, e, p, t) {
    const dive = e.state === 'dive';
    ctx.fillStyle = p.wing; ctx.strokeStyle = p.dark; ctx.lineWidth = 1;
    for (const sy of [-1, 1]) {
      for (const [ox, len, w0, back] of [[2, 22, 9, 0], [-3, 17, 7, 0.55]]) {
        const fl = dive ? 0.55 : 0.45 + 0.55 * Math.abs(Math.sin(t * 26 + e.seed + back));
        ctx.save(); ctx.translate(ox, sy * 3);
        ctx.rotate(sy * (Math.PI / 2 - 0.2 + back + (dive ? 0.6 : 0)));
        ctx.scale(fl, 1);
        ell(ctx, len / 2, 0, len / 2, w0 / 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.save();
    ell(ctx, -9, 0, 9, 5.5); ctx.fillStyle = p.body; ctx.fill(); ctx.clip();
    ctx.fillStyle = p.stripe; for (let i = 0; i < 3; i++) ctx.fillRect(-15 + i * 4.5, -6, 2, 12);
    ctx.restore();
    ctx.fillStyle = p.dark; tri(ctx, -17, -2, -24, 0, -17, 2); ctx.fill();
    ctx.fillStyle = p.dark; circ(ctx, 0, 0, 5); ctx.fill();
    ctx.fillStyle = p.body; circ(ctx, 6.5, 0, 4.5); ctx.fill();
    ctx.fillStyle = p.eye; circ(ctx, 8, -2.6, 2.3); ctx.fill(); circ(ctx, 8, 2.6, 2.3); ctx.fill();
  };

  E.bomber = function (ctx, e, p, t) {
    const fuse = e.fuse > 0;
    const pulse = fuse ? 1 + 0.1 * Math.abs(Math.sin(t * 30)) + (1 - e.fuse / 0.55) * 0.28 : 1 + Math.sin(t * 4 + e.seed) * 0.05;
    const R = 15 * pulse;
    ctx.strokeStyle = p.dark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 3; i++) for (const sy of [-1, 1]) {
      const bx = -6 + i * 6, k = Math.sin(e.anim * 1.5 + i + (sy > 0 ? 1.5 : 0)) * 3;
      ctx.moveTo(bx, sy * R * 0.7); ctx.lineTo(bx + k, sy * (R + 6));
    }
    ctx.stroke();
    ctx.fillStyle = fuse && Math.sin(t * 34) > 0 ? '#ff5a3a' : p.body;
    circ(ctx, -2, 0, R); ctx.fill();
    ctx.strokeStyle = p.dark; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-4, -8, 4, -2); ctx.moveTo(-12, 7); ctx.quadraticCurveTo(-2, 4, 6, 8); ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + e.seed, rr = R * 0.55, x = -2 + Math.cos(a) * rr, y = Math.sin(a) * rr;
      ctx.fillStyle = p.glow; circ(ctx, x, y, 3.2 + Math.sin(t * 6 + k) * 0.8 + (fuse ? 1.5 : 0)); ctx.fill();
      ctx.fillStyle = p.eye; circ(ctx, x - 0.6, y - 0.6, 1.2); ctx.fill();
    }
    ctx.fillStyle = p.skin; circ(ctx, R - 1, 0, 5.5); ctx.fill();
    ctx.fillStyle = '#1a1a10'; circ(ctx, R + 2, -2, 1.3); ctx.fill(); circ(ctx, R + 2, 2, 1.3); ctx.fill();
  };

  E.spitter = function (ctx, e, p, t) {
    const ph = e.anim, ch = e.charge || 0;
    ctx.strokeStyle = p.dark; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const lx of [3, -7]) for (const sy of [-1, 1]) {
      const k = Math.sin(ph * 1.4 + lx + (sy > 0 ? 2 : 0)) * 3;
      ctx.moveTo(lx, sy * 6); ctx.lineTo(lx + 4 + k, sy * 13);
    }
    ctx.stroke();
    ctx.fillStyle = p.body;
    for (let i = 0; i < 3; i++) { circ(ctx, -13 - i * 5, Math.sin(ph + i) * 2.5 * (i + 1) * 0.5, 5 - i * 1.3); ctx.fill(); }
    ell(ctx, -3, 0, 11, 8); ctx.fill();
    ctx.fillStyle = p.dark; for (const s of [[-6, -3], [-1, 4], [-9, 3], [1, -4]]) { circ(ctx, s[0], s[1], 1.4); ctx.fill(); }
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(14, Math.sin(ph * 0.7) * 2); ctx.stroke();
    ctx.globalAlpha *= 0.9;
    ctx.fillStyle = p.sac; circ(ctx, 9, 0, 3.5 + ch * 5); ctx.fill();
    ctx.globalAlpha /= 0.9;
    ctx.fillStyle = p.skin; ell(ctx, 16, 0, 6, 5); ctx.fill();
    if (e.spitAnim > 0 || ch > 0.6) { ctx.fillStyle = '#152006'; tri(ctx, 17, 0, 23, -3.5, 23, 3.5); ctx.fill(); }
    ctx.fillStyle = p.eye; circ(ctx, 16, -3.2, 1.6); ctx.fill(); circ(ctx, 16, 3.2, 1.6); ctx.fill();
  };

  function blob(ctx, e, p, t, R, nuc) {
    const n = 14;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, rr = R * (1 + 0.09 * Math.sin(t * 5 + i * 1.7 + e.seed));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = p.body; ctx.fill();
    ctx.strokeStyle = p.skin; ctx.lineWidth = 2; ctx.stroke();
    for (let k = 0; k < nuc; k++) {
      const a = t * 1.5 + k * TAU / nuc + e.seed;
      ctx.fillStyle = p.nucleus; circ(ctx, Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, R * 0.22); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ell(ctx, -R * 0.25, -R * 0.4, R * 0.32, R * 0.14, -0.4); ctx.fill();
    ctx.fillStyle = p.eye; circ(ctx, R * 0.5, 0, R * 0.24); ctx.fill();
    ctx.fillStyle = p.dark; circ(ctx, R * 0.6, 0, R * 0.11); ctx.fill();
  }
  E.splitter = (ctx, e, p, t) => blob(ctx, e, p, t, 19, 3);
  E.mini = (ctx, e, p, t) => blob(ctx, e, p, t, 9, 1);

  E.leaper = function (ctx, e, p) {
    const crouch = e.state === 'crouch' ? 1 : 0, leap = e.state === 'leap';
    const ph = e.anim;
    ctx.strokeStyle = p.dark; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [lx, ph2] of [[3, 0], [-7, Math.PI]]) for (const sy of [-1, 1]) {
      const k = leap ? -4 : Math.sin(ph + ph2 + (sy > 0 ? Math.PI : 0)) * 4;
      ctx.moveTo(lx, sy * 3); ctx.lineTo(lx - 2 + k, sy * (13 - crouch * 4)); ctx.lineTo(lx - 9 + k, sy * (18 - crouch * 3));
    }
    ctx.stroke();
    ctx.fillStyle = p.body; ell(ctx, -9, 0, 10, 5.5); ctx.fill();
    ctx.strokeStyle = p.skin; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-14 + i * 4, -4); ctx.lineTo(-14 + i * 4, 4); } ctx.stroke();
    ctx.fillStyle = p.skin; ell(ctx, 2, 0, 6.5, 4); ctx.fill();
    const raise = Math.max(crouch, e.atkAnim, leap ? 1 : 0);
    ctx.strokeStyle = p.blade; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const sy of [-1, 1]) {
      ctx.moveTo(5, sy * 3); ctx.lineTo(10 + raise * 2, sy * (9 + raise * 4));
      ctx.quadraticCurveTo(20 + raise * 6, sy * (8 + raise * 2), 23 + raise * 7, sy * (1 + raise));
    }
    ctx.stroke();
    ctx.fillStyle = p.body; tri(ctx, 7, -4.5, 15, 0, 7, 4.5); ctx.fill();
    ctx.fillStyle = p.eye; circ(ctx, 9.5, -2.6, 1.8); ctx.fill(); circ(ctx, 9.5, 2.6, 1.8); ctx.fill();
  };

  const Draw = {};
  Draw.enemy = function (ctx, e, t) {
    const p = e.hitFlash > 0 ? FLASH : e.pal;
    let sc = e.scale, alpha = 1;
    if (e.dying > 0) { const k = 1 - e.dying / e.maxDying; sc = 1 + k * 0.4; alpha = 1 - k; }
    if (sc <= 0.02) return;
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.flying) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)'; ell(ctx, 6, 12, e.r * 0.85 * sc, e.r * 0.55 * sc); ctx.fill();
      ctx.translate(0, -e.z);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.32)'; ell(ctx, 3, 5, e.r * 1.05 * sc, e.r * 0.85 * sc); ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.rotate(e.angle); ctx.scale(sc, sc);
    E[e.type](ctx, e, p, t);
    ctx.restore();
    if (e.dying <= 0 && e.maxHp >= 80 && e.hp < e.maxHp) {
      const w = e.r * 1.6, y = e.y - e.r - 12 - (e.flying ? e.z : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = '#ff4a3a'; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 3);
    }
  };

  /* ================= OYUNCU ================= */
  function drawGun(ctx, id, rc) {
    ctx.save(); ctx.translate(rc, 5);
    switch (id) {
      case 'pistol':
        ctx.fillStyle = '#1c1d1f'; ctx.fillRect(6, -2, 15, 4);
        ctx.fillStyle = '#44474c'; ctx.fillRect(7, -1.2, 12, 1.2);
        break;
      case 'rifle':
        ctx.fillStyle = '#22241f'; ctx.fillRect(-3, -2.5, 10, 5);
        ctx.fillStyle = '#2f332b'; ctx.fillRect(6, -2.8, 20, 5.6);
        ctx.fillStyle = '#141514'; ctx.fillRect(25, -1.3, 10, 2.6);
        ctx.fillStyle = '#3a3f33'; ctx.fillRect(13, 2.6, 4, 5.5);
        ctx.fillStyle = '#5a6650'; ctx.fillRect(9, -1, 11, 1.2);
        break;
      case 'machinegun':
        ctx.fillStyle = '#23251f'; ctx.fillRect(-4, -3, 10, 6);
        ctx.fillStyle = '#30342c'; ctx.fillRect(5, -3.5, 26, 7);
        ctx.fillStyle = '#4a4e44'; ctx.fillRect(28, -2.2, 14, 4.4);
        ctx.fillStyle = '#1a1b18'; for (let x = 30; x < 41; x += 3) ctx.fillRect(x, -1, 1.5, 2);
        ctx.fillStyle = '#4d5a32'; ctx.fillRect(12, 3, 9, 7);
        ctx.fillStyle = '#c9a548'; ctx.fillRect(13, 3.4, 1.5, 4); ctx.fillRect(16, 3.4, 1.5, 4);
        break;
      case 'shotgun':
        ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-4, -3, 12, 6);
        ctx.fillStyle = '#2a2a2a'; ctx.fillRect(7, -3, 13, 6);
        ctx.fillStyle = '#1b1b1b'; ctx.fillRect(19, -2.6, 16, 2.2); ctx.fillRect(19, 0.4, 16, 2.2);
        ctx.fillStyle = '#7a5530'; ctx.fillRect(21, -3.2, 7, 6.4);
        break;
      case 'rocket':
        ctx.fillStyle = '#3f4a2a'; ctx.fillRect(-10, -4.5, 44, 9);
        ctx.fillStyle = '#2c3420'; ctx.fillRect(-2, -4.5, 3, 9); ctx.fillRect(20, -4.5, 3, 9);
        ctx.fillStyle = '#6b7a3a'; ctx.beginPath(); ctx.moveTo(34, -4); ctx.lineTo(41, -2); ctx.lineTo(44, 0); ctx.lineTo(41, 2); ctx.lineTo(34, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1e1e1e'; ctx.fillRect(8, 4.5, 4, 5);
        break;
      case 'laser':
        ctx.fillStyle = '#c9ced8'; ctx.fillRect(0, -3, 30, 6);
        ctx.fillStyle = '#6b7280'; ctx.fillRect(4, 3, 5, 4);
        ctx.fillStyle = '#4df3ff'; ctx.fillRect(5, -0.8, 23, 1.6); ctx.fillRect(30, -2, 6, 4);
        break;
      case 'flamer':
        ctx.fillStyle = '#a33a1a'; ell(ctx, 6, 6, 7, 4.5); ctx.fill();
        ctx.fillStyle = '#d4552a'; ell(ctx, 4, 5, 3, 1.6); ctx.fill();
        ctx.fillStyle = '#2c2c2c'; ctx.fillRect(2, -3, 26, 6);
        ctx.fillStyle = '#5a5a5a'; ctx.fillRect(27, -2, 9, 4);
        ctx.fillStyle = '#ff9a2e'; circ(ctx, 37, 0, 1.6 + Math.random()); ctx.fill();
        break;
    }
    ctx.restore();
  }

  Draw.player = function (ctx, pl, t) {
    // atılma izi
    for (const g of pl.trail) {
      ctx.save(); ctx.globalAlpha = g.t * 1.6 * 0.5; ctx.translate(g.x, g.y); ctx.rotate(g.a);
      ctx.fillStyle = '#57d0ff'; ell(ctx, -1, 0, 10, 13); ctx.fill(); circ(ctx, 1, 0, 8); ctx.fill();
      ctx.restore();
    }
    if (!pl.alive) return;
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.fillStyle = 'rgba(0,0,0,0.38)'; ell(ctx, 3, 5, 16, 13); ctx.fill();
    ctx.rotate(pl.angle);
    const sw = Math.sin(pl.anim) * pl.moveAmt;
    const hurt = pl.hurtT > 0 && Math.sin(t * 60) > 0;
    const def = pl.wep.def;
    const rc = -pl.recoil * 4;
    ctx.fillStyle = '#1b1d18';
    ell(ctx, sw * 7, -6, 5.5, 3.4); ctx.fill();
    ell(ctx, -sw * 7, 6, 5.5, 3.4); ctx.fill();
    ctx.fillStyle = hurt ? '#ffffff' : '#353f26'; U.roundRect(ctx, -16, -8, 9, 16, 3); ctx.fill();
    ctx.fillStyle = hurt ? '#ffdddd' : '#283019'; ctx.fillRect(-15, -5.5, 6, 3); ctx.fillRect(-15, 2.5, 6, 3);
    ctx.fillStyle = hurt ? '#ffffff' : '#4f5d37'; ell(ctx, -1, 0, 9.5, 12.5); ctx.fill();
    ctx.fillStyle = hurt ? '#ffd0d0' : '#3c4829';
    U.roundRect(ctx, -5, -11.5, 7, 5, 1.5); ctx.fill(); U.roundRect(ctx, -5, 6.5, 7, 5, 1.5); ctx.fill();
    drawGun(ctx, def.id, rc);
    const front = Math.min(def.len - 12, 20) + rc;
    ctx.lineCap = 'round'; ctx.strokeStyle = hurt ? '#ffffff' : '#4a5734'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(front, 3.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(7 + rc, 6.5); ctx.stroke();
    ctx.fillStyle = '#26271f'; circ(ctx, front, 4, 2.7); ctx.fill(); circ(ctx, 7 + rc, 6.5, 2.7); ctx.fill();
    ctx.fillStyle = hurt ? '#ffffff' : '#55663a'; circ(ctx, 1, 0, 8.2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,38,20,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, 4); ctx.moveTo(-6, 4); ctx.lineTo(6, -4); ctx.moveTo(-7, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; circ(ctx, -1, -2.5, 4); ctx.fill();
    ctx.fillStyle = '#1c2016'; ctx.fillRect(7, -3.5, 2.2, 7);
    ctx.restore();
  };

  Draw.playerFx = function (ctx, pl, t) {
    if (!pl.alive) return;
    if (pl.pw.shield > 0) {
      const a = pl.pw.shield < 2 ? (Math.sin(t * 25) > 0 ? 0.9 : 0.35) : 1;
      ctx.globalAlpha = 0.55 * a;
      ctx.drawImage(MS.glowSprite('#6aa8ff'), pl.x - 34, pl.y - 34, 68, 68);
      ctx.globalAlpha = 0.85 * a;
      ctx.strokeStyle = '#9cc8ff'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const ang = i / 6 * TAU + t * 1.2; const x = pl.x + Math.cos(ang) * 27, y = pl.y + Math.sin(ang) * 27; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (pl.muzzleT > 0) {
      const d = pl.wep.def, L = d.len + 2 - pl.recoil * 4;
      const ca = Math.cos(pl.angle), sa = Math.sin(pl.angle);
      const mx = pl.x + ca * L - sa * 5, my = pl.y + sa * L + ca * 5;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(pl.angle);
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(16 + Math.random() * 8, 0); ctx.lineTo(0, 3); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(9, 0); ctx.lineTo(2, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (pl.pw.speed > 0 || pl.pw.damage > 0 || pl.pw.rapid > 0) {
      const col = pl.pw.damage > 0 ? '#ff4040' : pl.pw.rapid > 0 ? '#ff9a2e' : '#35c4ff';
      ctx.globalAlpha = 0.25 + Math.sin(t * 8) * 0.08;
      ctx.drawImage(MS.glowSprite(col), pl.x - 30, pl.y - 30, 60, 60);
      ctx.globalAlpha = 1;
    }
  };

  /* ================= DROPLAR ================= */
  function dropIcon(ctx, type, col) {
    switch (type) {
      case 'ammo':
        for (let i = -1; i <= 1; i++) {
          ctx.fillStyle = '#c9952e'; ctx.fillRect(i * 5 - 1.7, -2, 3.4, 8);
          ctx.fillStyle = '#f0c870'; tri(ctx, i * 5 - 1.7, -2, i * 5, -7.5, i * 5 + 1.7, -2); ctx.fill();
        }
        break;
      case 'health':
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-2.6, -7.5, 5.2, 15); ctx.fillRect(-7.5, -2.6, 15, 5.2);
        break;
      case 'damage':
        ctx.fillStyle = col; circ(ctx, 0, -1.5, 6.5); ctx.fill(); ctx.fillRect(-4, 3, 8, 4.5);
        ctx.fillStyle = '#15181c'; circ(ctx, -2.5, -1.5, 1.9); ctx.fill(); circ(ctx, 2.5, -1.5, 1.9); ctx.fill();
        ctx.fillRect(-2.2, 4.5, 1.2, 3); ctx.fillRect(1, 4.5, 1.2, 3);
        break;
      case 'speed':
        ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-1, 0); ctx.lineTo(-7, 6); ctx.moveTo(0, -6); ctx.lineTo(6, 0); ctx.lineTo(0, 6); ctx.stroke();
        break;
      case 'rapid':
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(2.5, -8.5); ctx.lineTo(-5, 1.5); ctx.lineTo(-0.5, 1.5); ctx.lineTo(-2.5, 8.5); ctx.lineTo(5.5, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
        break;
      case 'explosive':
        ctx.fillStyle = col; circ(ctx, -1, 1.5, 5.8); ctx.fill();
        ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(2.5, -3); ctx.quadraticCurveTo(5, -6, 4, -8); ctx.stroke();
        ctx.fillStyle = '#fff2a8'; circ(ctx, 4.2, -8.2, 1.8); ctx.fill();
        break;
      case 'shield':
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, -5); ctx.lineTo(6, 3); ctx.lineTo(0, 8.5); ctx.lineTo(-6, 3); ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 5.5); ctx.stroke();
        break;
      case 'weapon':
        ctx.fillStyle = col;
        ctx.fillRect(-9, -2.5, 15, 4.5); ctx.fillRect(-7, 1.5, 3.5, 5.5); ctx.fillRect(5, -1.5, 5, 2.5); ctx.fillRect(-1, 2, 3, 3);
        break;
    }
  }

  Draw.drop = function (ctx, d, t) {
    const def = MS.DROPS[d.type];
    const blink = d.life < 4 && Math.sin(t * 20) > 0;
    const sc = d.spawn < 1 ? Math.max(0.01, U.easeOutBack(d.spawn)) : 1;
    const bob = Math.sin(t * 3 + d.seed) * 3;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.45 + Math.sin(t * 4 + d.seed) * 0.12;
    ctx.drawImage(MS.glowSprite(def.color), -34, -34, 68, 68);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.save(); ctx.rotate(t * 1.4 + d.seed);
    ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
    circ(ctx, 0, 0, 21 * sc); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ell(ctx, 2, 6, 12 * sc, 6 * sc); ctx.fill();
    ctx.translate(0, -5 + bob); ctx.scale(sc, sc);
    U.roundRect(ctx, -12, -12, 24, 24, 5);
    ctx.fillStyle = d.type === 'health' ? '#1f9e5a' : '#14171b'; ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.stroke();
    dropIcon(ctx, d.type, def.color);
    ctx.restore();
  };

  MS.Draw = Draw;
})(window.MS);
