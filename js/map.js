/* Monster Survival — savaş alanı: zemin dokuları (parçalı önbellek), engeller, çarpışma */
(function (MS) {
  'use strict';
  const U = MS.U, TAU = U.TAU;
  const CH = 512;           // zemin parça boyutu
  const HIT = { t: 0, o: null };

  /* ----- Döşenebilir zemin dokusu ----- */
  function buildBaseTile() {
    const S = 256;
    const c = U.makeCanvas(S, S), g = c.getContext('2d');
    const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4;
        const lf = Math.sin(x / S * TAU * 2) * Math.cos(y / S * TAU * 3) * 5 + Math.sin((x + y) / S * TAU) * 4;
        const n = (Math.random() - 0.5) * 16 + lf;
        d[i] = 37 + n; d[i + 1] = 36 + n * 0.95; d[i + 2] = 30 + n * 0.85; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 280; k++) {
      const x = Math.random() * (S - 4), y = Math.random() * (S - 4), s = Math.random() * 2 + 0.6;
      g.fillStyle = Math.random() < 0.55 ? 'rgba(0,0,0,0.35)' : 'rgba(120,115,95,0.22)';
      g.fillRect(x, y, s, s);
    }
    return c;
  }

  function hazardPattern() {
    const c = U.makeCanvas(32, 32), g = c.getContext('2d');
    g.fillStyle = '#16140f'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#c99a1a';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.lineTo(0, 16); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.lineTo(0, 32); g.closePath(); g.fill();
    return c;
  }

  function blobPoints(r, n, jitter) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, rr = r * (1 - jitter + Math.random() * jitter * 2);
      pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    return pts;
  }
  function crackPoints(len) {
    const pts = [0, 0]; let x = 0, y = 0, a = Math.random() * TAU;
    const n = 4 + (Math.random() * 5 | 0);
    for (let i = 0; i < n; i++) { a += U.rand(-0.8, 0.8); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push(x, y); }
    return pts;
  }
  function polyPath(g, pts, ox, oy) {
    g.beginPath(); g.moveTo(ox + pts[0], oy + pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(ox + pts[i], oy + pts[i + 1]);
  }

  /* ----- Zemin çıkartmaları (deterministik: tüm rastgelelik üretimde saklanır) ----- */
  const DECAL_DRAW = {
    road(g, d) {
      g.fillStyle = '#1e1f21'; g.fillRect(d.x, d.y, d.w, d.h);
      for (const p of d.patches) { g.fillStyle = p[4]; g.fillRect(p[0], p[1], p[2], p[3]); }
      g.fillStyle = 'rgba(120,118,100,0.45)';
      if (d.v) { g.fillRect(d.x + 8, d.y, 3, d.h); g.fillRect(d.x + d.w - 11, d.y, 3, d.h); }
      else { g.fillRect(d.x, d.y + 8, d.w, 3); g.fillRect(d.x, d.y + d.h - 11, d.w, 3); }
      g.fillStyle = 'rgba(190,160,60,0.5)';
      const len = d.v ? d.h : d.w;
      for (let s = 20; s < len; s += 90) {
        if (d.gaps.has((s / 90) | 0)) continue;
        if (d.v) g.fillRect(d.x + d.w / 2 - 3, d.y + s, 6, 42); else g.fillRect(d.x + s, d.y + d.h / 2 - 3, 42, 6);
      }
    },
    pad(g, d) {
      g.fillStyle = '#383835'; g.fillRect(d.x, d.y, d.w, d.h);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
      g.beginPath();
      for (let x = d.x + 64; x < d.x + d.w; x += 64) { g.moveTo(x, d.y); g.lineTo(x, d.y + d.h); }
      for (let y = d.y + 64; y < d.y + d.h; y += 64) { g.moveTo(d.x, y); g.lineTo(d.x + d.w, y); }
      g.stroke();
      for (const s of d.stains) { g.fillStyle = s[3]; U.circ(g, s[0], s[1], s[2]); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; g.strokeRect(d.x, d.y, d.w, d.h);
    },
    helipad(g, d) {
      g.fillStyle = '#323230'; U.circ(g, d.x, d.y, d.r); g.fill();
      g.strokeStyle = 'rgba(200,190,150,0.45)'; g.lineWidth = 6; U.circ(g, d.x, d.y, d.r - 12); g.stroke();
      g.fillStyle = 'rgba(210,200,160,0.4)';
      g.fillRect(d.x - 34, d.y - 42, 14, 84); g.fillRect(d.x + 20, d.y - 42, 14, 84); g.fillRect(d.x - 20, d.y - 7, 40, 14);
    },
    dirt(g, d) {
      g.fillStyle = 'rgba(66,52,34,0.5)'; polyPath(g, d.pts, d.x, d.y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(46,37,25,0.4)'; polyPath(g, d.pts2, d.x, d.y); g.closePath(); g.fill();
    },
    crater(g, d) {
      const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      gr.addColorStop(0, 'rgba(8,7,6,0.85)'); gr.addColorStop(0.6, 'rgba(20,18,15,0.6)'); gr.addColorStop(1, 'rgba(20,18,15,0)');
      g.fillStyle = gr; U.circ(g, d.x, d.y, d.r); g.fill();
      g.strokeStyle = 'rgba(95,85,68,0.35)'; g.lineWidth = d.r * 0.14; U.circ(g, d.x, d.y, d.r * 0.82); g.stroke();
      for (const s of d.stones) { g.fillStyle = s[3]; g.fillRect(d.x + s[0], d.y + s[1], s[2], s[2]); }
    },
    scorch(g, d) {
      const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; U.circ(g, d.x, d.y, d.r); g.fill();
    },
    crack(g, d) {
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.6; g.lineJoin = 'round';
      polyPath(g, d.pts, d.x, d.y); g.stroke();
      if (d.br) { polyPath(g, d.br, d.x + d.pts[4], d.y + d.pts[5]); g.stroke(); }
    },
    rubble(g, d) {
      for (const s of d.stones) {
        g.fillStyle = s[4];
        g.beginPath(); g.moveTo(d.x + s[0], d.y + s[1] - s[2]); g.lineTo(d.x + s[0] + s[2], d.y + s[1] + s[3]); g.lineTo(d.x + s[0] - s[2], d.y + s[1] + s[2] * 0.6); g.closePath(); g.fill();
      }
    },
    grass(g, d) {
      g.lineWidth = 1.3;
      for (const b of d.blades) {
        g.strokeStyle = b[4];
        g.beginPath(); g.moveTo(d.x + b[0], d.y + b[1]); g.lineTo(d.x + b[0] + b[2], d.y + b[1] + b[3]); g.stroke();
      }
    },
    oil(g, d) {
      g.fillStyle = 'rgba(6,6,8,0.55)'; U.ell(g, d.x, d.y, d.rx, d.ry, d.rot); g.fill();
      g.fillStyle = 'rgba(90,60,140,0.12)'; U.ell(g, d.x - d.rx * 0.2, d.y - d.ry * 0.2, d.rx * 0.5, d.ry * 0.4, d.rot); g.fill();
    },
  };

  /* ----- Engel sprite çizimleri (bir kere önbelleğe alınır) ----- */
  function drawTruck(g, L, W, o) {
    // tekerlekler
    g.fillStyle = '#0f0f10';
    for (const fx of [0.14, 0.34, 0.8]) { g.fillRect(L * fx - 11, -4, 22, 8); g.fillRect(L * fx - 11, W - 4, 22, 8); }
    U.roundRect(g, 0, 0, L, W, 8);
    g.fillStyle = o.burned ? '#35302b' : o.col; g.fill();
    // kasa
    g.fillStyle = o.burned ? '#2a2622' : 'rgba(0,0,0,0.18)';
    g.fillRect(6, 6, L * 0.62, W - 12);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
    g.beginPath();
    for (let x = 14; x < L * 0.62; x += 14) { g.moveTo(x, 8); g.lineTo(x, W - 8); }
    g.stroke();
    // kabin
    U.roundRect(g, L * 0.7, 3, L * 0.28, W - 6, 6);
    g.fillStyle = o.burned ? '#3d3732' : o.col2; g.fill();
    g.fillStyle = '#111416'; g.fillRect(L * 0.86, 7, L * 0.08, W - 14);
    g.strokeStyle = 'rgba(200,220,230,0.25)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(L * 0.87, 10); g.lineTo(L * 0.92, W * 0.5); g.lineTo(L * 0.88, W - 10); g.stroke();
    // pas ve yanık lekeleri
    for (const s of o.spots) {
      const gr = g.createRadialGradient(s[0] * L, s[1] * W, 0, s[0] * L, s[1] * W, s[2]);
      gr.addColorStop(0, s[3]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(s[0] * L - s[2], s[1] * W - s[2], s[2] * 2, s[2] * 2);
    }
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; U.roundRect(g, 1, 1, L - 2, W - 2, 8); g.stroke();
  }

  const OBS_DRAW = {
    wall(g, o, w, h) {
      g.fillStyle = '#3e3d39'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#64625b'; g.fillRect(2, 2, w - 4, h - 4);
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1;
      g.beginPath();
      if (w > h) { for (let x = 18; x < w; x += 18) { g.moveTo(x, 2); g.lineTo(x, h - 2); } g.moveTo(2, h / 2); g.lineTo(w - 2, h / 2); }
      else { for (let y = 18; y < h; y += 18) { g.moveTo(2, y); g.lineTo(w - 2, y); } g.moveTo(w / 2, 2); g.lineTo(w / 2, h - 2); }
      g.stroke();
      for (const c of o.chips) { g.fillStyle = c[3]; g.fillRect(c[0] * w, c[1] * h, c[2], c[2]); }
      g.strokeStyle = '#7a4a2a'; g.lineWidth = 2;
      g.beginPath();
      for (const r of o.rebar) { g.moveTo(r[0], r[1]); g.lineTo(r[2], r[3]); }
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1.5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
    },
    vehicle(g, o, w, h) {
      if (o.vertical) { g.save(); g.translate(w, 0); g.rotate(Math.PI / 2); drawTruck(g, h, w, o); g.restore(); }
      else drawTruck(g, w, h, o);
    },
    barrier(g, o, w, h) {
      U.roundRect(g, 0, 0, w, h, 4); g.fillStyle = '#76756f'; g.fill();
      g.fillStyle = '#a3a29a';
      if (w > h) g.fillRect(4, h / 2 - 3, w - 8, 6); else g.fillRect(w / 2 - 3, 4, 6, h - 8);
      g.fillStyle = '#c99a1a';
      if (w > h) { g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); } else { g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); }
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5; U.roundRect(g, 0.5, 0.5, w - 1, h - 1, 4); g.stroke();
    },
    sandbag(g, o, w, h) {
      const horiz = w >= h, len = horiz ? w : h, th = horiz ? h : w;
      const rows = th > 20 ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? 11 : 0;
        for (let s = -off; s < len; s += 22) {
          const a = Math.max(0, s), b = Math.min(len, s + 21);
          if (b - a < 6) continue;
          const cx = (a + b) / 2, cy = th / rows * (r + 0.5);
          const x = horiz ? cx : cy, y = horiz ? cy : cx;
          const rx = horiz ? (b - a) / 2 : th / rows / 2 - 0.5, ry = horiz ? th / rows / 2 - 0.5 : (b - a) / 2;
          g.fillStyle = '#857552'; U.ell(g, x, y, rx, ry); g.fill();
          g.strokeStyle = '#4f4430'; g.lineWidth = 1.2; g.stroke();
          g.fillStyle = 'rgba(255,240,200,0.12)'; U.ell(g, x - rx * 0.2, y - ry * 0.25, rx * 0.5, ry * 0.4); g.fill();
        }
      }
    },
    crate(g, o, w, h) {
      if (o.ammo) {
        g.fillStyle = '#3d4a2a'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#4f5f36'; g.fillRect(3, 3, w - 6, h - 6);
        g.fillStyle = '#2c3520'; g.fillRect(0, h / 2 - 2, w, 4);
        g.fillStyle = 'rgba(230,220,170,0.6)'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('AMMO', w / 2, h / 2 - 5);
      } else {
        g.fillStyle = '#5a4020'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#7a5a30'; g.fillRect(3, 3, w - 6, h - 6);
        g.strokeStyle = '#4a3418'; g.lineWidth = 1;
        g.beginPath(); for (let y = 10; y < h; y += 9) { g.moveTo(3, y); g.lineTo(w - 3, y); } g.stroke();
        g.strokeStyle = '#4a3418'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(5, 5); g.lineTo(w - 5, h - 5); g.moveTo(w - 5, 5); g.lineTo(5, h - 5); g.stroke();
      }
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    },
    trap(g, o, w, h) {
      g.lineCap = 'round';
      const beams = [[4, 4, w - 4, h - 4], [w - 4, 4, 4, h - 4], [w / 2, 2, w / 2, h - 2]];
      g.strokeStyle = '#2b2d30'; g.lineWidth = 7; g.beginPath(); for (const b of beams) { g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); } g.stroke();
      g.strokeStyle = '#6a6e73'; g.lineWidth = 2.5; g.beginPath(); for (const b of beams) { g.moveTo(b[0], b[1]); g.lineTo(b[2], b[3]); } g.stroke();
    },
    barrel(g, o, w, h) {
      const r = o.r, cx = w / 2, cy = h / 2;
      g.fillStyle = o.col; U.circ(g, cx, cy, r); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2; U.circ(g, cx, cy, r - 1); g.stroke();
      g.lineWidth = 1.5; U.circ(g, cx, cy, r * 0.68); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.35)'; U.circ(g, cx + r * 0.35, cy - r * 0.3, 2.5); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r - 3, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
      if (o.explosive) {
        g.fillStyle = '#ffcc00';
        U.tri(g, cx, cy - 6, cx + 6, cy + 5, cx - 6, cy + 5); g.fill();
        g.fillStyle = '#1a1a1a'; g.fillRect(cx - 1, cy - 2, 2, 4); g.fillRect(cx - 1, cy + 3, 2, 1.5);
      }
    },
  };

  class GameMap {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.obstacles = []; this.decals = [];
      this.cell = 256;
      this.cols = Math.ceil(w / this.cell); this.rows = Math.ceil(h / this.cell);
      this.grid = []; for (let i = 0; i < this.cols * this.rows; i++) this.grid.push([]);
      this.qid = 0; this.qbuf = [];
      this.chunks = new Map(); this.maxChunks = 40; this.frame = 0;
      this.baseTile = buildBaseTile();
      const tmp = document.createElement('canvas').getContext('2d');
      this.pattern = tmp.createPattern(this.baseTile, 'repeat');
      this.hazardPat = tmp.createPattern(hazardPattern(), 'repeat');
      this.miniDirty = true; this.miniCanvas = null;
      this.generate();
    }

    /* ---------------- Üretim ---------------- */
    generate() {
      const W = this.w, H = this.h, cx = W / 2, cy = H / 2, R = U.rand;
      const D = this.decals;
      // Yollar
      const roadY = cy + U.pick([-1, 1]) * R(480, 900), roadX = cx + U.pick([-1, 1]) * R(420, 900);
      const mkRoad = (x, y, w, h, v) => {
        const patches = [];
        for (let i = 0; i < 40; i++) {
          const px = v ? x + R(10, w - 50) : R(0, W), py = v ? R(0, H) : y + R(10, h - 50);
          patches.push([px, py, R(30, 120), R(20, 50), Math.random() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(80,78,70,0.18)']);
        }
        const gaps = new Set(); for (let i = 0; i < 12; i++) gaps.add(U.randInt(0, 45));
        D.push({ k: 'road', x, y, w, h, v, patches, gaps, bx: x, by: y, bw: w, bh: h });
      };
      mkRoad(0, roadY - 70, W, 140, false);
      mkRoad(roadX - 70, 0, 140, H, true);
      // Beton zeminler (üs kalıntıları)
      this.pads = [];
      for (let i = 0, tries = 0; i < 7 && tries < 200; tries++) {
        const w = R(280, 520), h = R(220, 420), x = R(150, W - w - 150), y = R(150, H - h - 150);
        if (Math.hypot(x + w / 2 - cx, y + h / 2 - cy) < 520) continue;
        if (this.pads.some(p => x < p.x + p.w + 120 && x + w + 120 > p.x && y < p.y + p.h + 120 && y + h + 120 > p.y)) continue;
        const stains = []; for (let s = 0; s < 10; s++) stains.push([x + R(0, w), y + R(0, h), R(6, 30), 'rgba(0,0,0,' + R(0.08, 0.25).toFixed(2) + ')']);
        const pad = { k: 'pad', x, y, w, h, stains, bx: x, by: y, bw: w, bh: h };
        D.push(pad); this.pads.push(pad); i++;
      }
      // Helikopter pisti
      { const x = cx + U.pick([-1, 1]) * R(250, 330), y = cy + U.pick([-1, 1]) * R(250, 330); D.push({ k: 'helipad', x, y, r: 115, bx: x - 115, by: y - 115, bw: 230, bh: 230 }); }
      // Toprak lekeleri
      for (let i = 0; i < 70; i++) { const x = R(0, W), y = R(0, H), r = R(60, 200); D.push({ k: 'dirt', x, y, pts: blobPoints(r, 12, 0.3), pts2: blobPoints(r * 0.55, 10, 0.35), bx: x - r * 1.3, by: y - r * 1.3, bw: r * 2.6, bh: r * 2.6 }); }
      for (let i = 0; i < 60; i++) { const x = R(0, W), y = R(0, H), b = []; for (let k = 0; k < 14; k++) { const a = R(-2.2, -0.9); b.push([R(-14, 14), R(-8, 8), Math.cos(a) * R(4, 9), Math.sin(a) * R(4, 9), U.pick(['#4a4f2a', '#5d5a32', '#3d4022'])]); } D.push({ k: 'grass', x, y, blades: b, bx: x - 25, by: y - 25, bw: 50, bh: 50 }); }
      for (let i = 0; i < 18; i++) { const x = R(0, W), y = R(0, H), rx = R(20, 50); D.push({ k: 'oil', x, y, rx, ry: rx * R(0.5, 0.8), rot: R(0, 3), bx: x - rx, by: y - rx, bw: rx * 2, bh: rx * 2 }); }
      for (let i = 0; i < 34; i++) { const x = R(0, W), y = R(0, H), r = R(35, 90), st = []; for (let k = 0; k < 12; k++) { const a = R(0, TAU), d = r * R(0.7, 1.2); st.push([Math.cos(a) * d, Math.sin(a) * d, R(2, 5), U.pick(['#4a4740', '#5a564d', '#38352f'])]); } D.push({ k: 'crater', x, y, r, stones: st, bx: x - r * 1.3, by: y - r * 1.3, bw: r * 2.6, bh: r * 2.6 }); }
      for (let i = 0; i < 30; i++) { const x = R(0, W), y = R(0, H), r = R(40, 110); D.push({ k: 'scorch', x, y, r, bx: x - r, by: y - r, bw: r * 2, bh: r * 2 }); }
      for (let i = 0; i < 90; i++) { const x = R(0, W), y = R(0, H), len = R(40, 140), pts = crackPoints(len); D.push({ k: 'crack', x, y, pts, br: Math.random() < 0.5 ? crackPoints(len * 0.4) : null, bx: x - len, by: y - len, bw: len * 2, bh: len * 2 }); }
      for (let i = 0; i < 70; i++) { const x = R(0, W), y = R(0, H), st = []; for (let k = 0; k < 9; k++) st.push([R(-28, 28), R(-28, 28), R(2, 6), R(1, 4), U.pick(['#55534d', '#6a675f', '#45433d', '#5d4a3a'])]); D.push({ k: 'rubble', x, y, stones: st, bx: x - 36, by: y - 36, bw: 72, bh: 72 }); }

      this.placeObstacles();
    }

    _free(x, y, w, h, margin) {
      if (x < 110 || y < 110 || x + w > this.w - 110 || y + h > this.h - 110) return false;
      const cx = this.w / 2, cy = this.h / 2;
      const nx = U.clamp(cx, x, x + w), ny = U.clamp(cy, y, y + h);
      if ((nx - cx) ** 2 + (ny - cy) ** 2 < 330 * 330) return false;
      for (const o of this.obstacles) {
        if (x - margin < o.x + o.w && x + w + margin > o.x && y - margin < o.y + o.h && y + h + margin > o.y) return false;
      }
      return true;
    }
    _tryPlace(make, tries, margin) {
      for (let t = 0; t < tries; t++) {
        const o = make();
        if (this._free(o.x, o.y, o.w, o.h, margin)) { this.add(o); return o; }
      }
      return null;
    }

    placeObstacles() {
      const R = U.rand, W = this.w, H = this.h;
      const chips = () => { const a = []; for (let i = 0; i < 6; i++) a.push([R(0.05, 0.9), R(0.1, 0.8), R(2, 5), Math.random() < 0.5 ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.08)']); return a; };
      // Yıkık bina duvarları — beton zeminlerin kenarlarında, aralıklı
      for (const p of this.pads.slice(0, 5)) {
        const T = 22;
        const edges = [
          { x: p.x, y: p.y, len: p.w, horiz: true }, { x: p.x, y: p.y + p.h - T, len: p.w, horiz: true },
          { x: p.x, y: p.y, len: p.h, horiz: false }, { x: p.x + p.w - T, y: p.y, len: p.h, horiz: false },
        ];
        for (const e of edges) {
          if (Math.random() < 0.2) continue;
          let s = 0;
          while (s < e.len - 30) {
            const segLen = Math.min(e.len - s, R(70, 170));
            if (Math.random() < 0.72) {
              const o = e.horiz ? { kind: 'wall', x: e.x + s, y: e.y, w: segLen, h: T } : { kind: 'wall', x: e.x, y: e.y + s, w: T, h: segLen };
              o.chips = chips(); o.rebar = [];
              if (this._free(o.x, o.y, o.w, o.h, -2)) this.add(o);
            }
            s += segLen + R(75, 130);
          }
        }
      }
      // Kırık araçlar
      for (let i = 0; i < 11; i++) {
        this._tryPlace(() => {
          const truck = Math.random() < 0.6, L = truck ? R(140, 165) : R(100, 118), Wd = truck ? R(58, 66) : R(50, 56), v = Math.random() < 0.5;
          const spots = []; for (let k = 0; k < 5; k++) spots.push([R(0.1, 0.9), R(0.2, 0.8), R(8, 22), Math.random() < 0.5 ? 'rgba(0,0,0,0.55)' : 'rgba(110,55,25,0.55)']);
          const pal = U.pick([['#4b5233', '#5c6440'], ['#4a4f55', '#5c636a'], ['#5a4a32', '#6b5a3e']]);
          return { kind: 'vehicle', x: R(150, W - 300), y: R(150, H - 300), w: v ? Wd : L, h: v ? L : Wd, vertical: v, burned: Math.random() < 0.45, col: pal[0], col2: pal[1], spots };
        }, 40, 80);
      }
      // Beton bariyer hatları
      for (let i = 0; i < 14; i++) {
        const horiz = Math.random() < 0.5, n = U.randInt(2, 3), bw = horiz ? 88 : 22, bh = horiz ? 22 : 88;
        const x0 = R(150, W - 400), y0 = R(150, H - 400);
        const tw = horiz ? n * (bw + 6) : bw, th = horiz ? bh : n * (bh + 6);
        if (!this._free(x0, y0, tw, th, 70)) continue;
        for (let k = 0; k < n; k++) this.add({ kind: 'barrier', x: x0 + (horiz ? k * (bw + 6) : 0), y: y0 + (horiz ? 0 : k * (bh + 6)), w: bw, h: bh });
      }
      // Kum torbası mevzileri (U şekli)
      for (let i = 0; i < 9; i++) {
        const x0 = R(150, W - 300), y0 = R(150, H - 300), dir = U.randInt(0, 3);
        const S = 130, T = 26;
        if (!this._free(x0 - 10, y0 - 10, S + 20, S * 0.65 + 20, 60)) continue;
        const parts = dir === 0 ? [[0, 0, S, T], [0, T, T, S * 0.4], [S - T, T, T, S * 0.4]]
          : dir === 1 ? [[0, S * 0.65 - T, S, T], [0, S * 0.65 - T - S * 0.4, T, S * 0.4], [S - T, S * 0.65 - T - S * 0.4, T, S * 0.4]]
          : dir === 2 ? [[0, 0, T, S * 0.65], [T, 0, S * 0.4, T], [T, S * 0.65 - T, S * 0.4, T]]
          : [[S * 0.65 - T, 0, T, S * 0.65], [S * 0.65 - T - S * 0.4, 0, S * 0.4, T], [S * 0.65 - T - S * 0.4, S * 0.65 - T, S * 0.4, T]];
        for (const p of parts) this.add({ kind: 'sandbag', x: x0 + p[0], y: y0 + p[1], w: p[2], h: p[3] });
      }
      // Sandık kümeleri
      for (let i = 0; i < 16; i++) {
        const x0 = R(150, W - 250), y0 = R(150, H - 250), n = U.randInt(1, 4), ammo = Math.random() < 0.4;
        if (!this._free(x0 - 5, y0 - 5, 100, 100, 55)) continue;
        const spots = [[0, 0], [44, 0], [0, 44], [44, 44]].sort(() => Math.random() - 0.5).slice(0, n);
        for (const s of spots) this.add({ kind: 'crate', x: x0 + s[0], y: y0 + s[1], w: 40, h: 40, ammo });
      }
      // Tank tuzakları
      for (let i = 0; i < 22; i++) this._tryPlace(() => ({ kind: 'trap', x: R(150, W - 200), y: R(150, H - 200), w: 34, h: 34 }), 20, 60);
      // Variller
      for (let i = 0; i < 20; i++) {
        const x0 = R(160, W - 220), y0 = R(160, H - 220), n = U.randInt(1, 4);
        if (!this._free(x0 - 20, y0 - 20, 90, 90, 50)) continue;
        for (let k = 0; k < n; k++) {
          const r = 15, cx = x0 + (k % 2) * 34, cy = y0 + ((k / 2) | 0) * 34;
          const explosive = Math.random() < 0.38;
          this.add({ kind: 'barrel', circle: true, r, cx, cy, x: cx - r, y: cy - r, w: r * 2, h: r * 2, explosive, hp: 30, col: explosive ? '#a3241b' : U.pick(['#3f5a3a', '#405064', '#5d4a2e']) });
        }
      }
    }

    add(o) {
      o.alive = true; o.flash = 0;
      if (!o.circle) { o.cx = o.x + o.w / 2; o.cy = o.y + o.h / 2; }
      this.buildSprite(o);
      this.obstacles.push(o);
      this._gridEach(o, cell => cell.push(o));
      this.miniDirty = true;
    }
    _gridEach(o, fn) {
      const c = this.cell;
      const x0 = Math.max(0, Math.floor(o.x / c)), x1 = Math.min(this.cols - 1, Math.floor((o.x + o.w) / c));
      const y0 = Math.max(0, Math.floor(o.y / c)), y1 = Math.min(this.rows - 1, Math.floor((o.y + o.h) / c));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(this.grid[y * this.cols + x]);
    }
    remove(o) {
      if (!o.alive) return;
      o.alive = false;
      this._gridEach(o, cell => { const i = cell.indexOf(o); if (i >= 0) cell.splice(i, 1); });
      const i = this.obstacles.indexOf(o); if (i >= 0) this.obstacles.splice(i, 1);
      this.miniDirty = true;
    }
    buildSprite(o) {
      const pad = 16;
      const c = U.makeCanvas(o.w + pad * 2 + 10, o.h + pad * 2 + 10), g = c.getContext('2d');
      g.translate(pad, pad);
      // gölge
      g.save(); g.translate(7, 9); g.fillStyle = 'rgba(0,0,0,0.42)';
      if (o.circle) { U.circ(g, o.r, o.r, o.r + 1); g.fill(); }
      else if (o.kind === 'trap') { U.circ(g, o.w / 2, o.h / 2, o.w * 0.4); g.fill(); }
      else { U.roundRect(g, 0, 0, o.w, o.h, 6); g.fill(); }
      g.restore();
      OBS_DRAW[o.kind](g, o, o.w, o.h);
      o.spr = c; o.pad = pad;
    }

    /* ---------------- Sorgular ---------------- */
    query(x, y, r) {
      const out = this.qbuf; out.length = 0;
      const id = ++this.qid, c = this.cell;
      const x0 = Math.max(0, Math.floor((x - r) / c)), x1 = Math.min(this.cols - 1, Math.floor((x + r) / c));
      const y0 = Math.max(0, Math.floor((y - r) / c)), y1 = Math.min(this.rows - 1, Math.floor((y + r) / c));
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const cell = this.grid[cy * this.cols + cx];
        for (let k = 0; k < cell.length; k++) { const o = cell[k]; if (o._q !== id) { o._q = id; out.push(o); } }
      }
      return out;
    }
    collideCircle(e, rr) {
      const r = rr || e.r;
      let hit = false;
      const list = this.query(e.x, e.y, r + 4);
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o.circle) {
          const dx = e.x - o.cx, dy = e.y - o.cy, m = r + o.r, d2 = dx * dx + dy * dy;
          if (d2 < m * m) { const d = Math.sqrt(d2) || 0.01, p = m - d; e.x += dx / d * p; e.y += dy / d * p; hit = true; }
        } else {
          const p = U.circleRectPush(e.x, e.y, r, o.x, o.y, o.w, o.h);
          if (p) { e.x += p.x; e.y += p.y; hit = true; }
        }
      }
      if (e.x < r) e.x = r; else if (e.x > this.w - r) e.x = this.w - r;
      if (e.y < r) e.y = r; else if (e.y > this.h - r) e.y = this.h - r;
      return hit;
    }
    segmentHit(x1, y1, x2, y2) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, hr = Math.hypot(x2 - x1, y2 - y1) / 2 + 20;
      const list = this.query(mx, my, hr);
      let best = 2, bo = null;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        const t = o.circle ? U.segCircle(x1, y1, x2, y2, o.cx, o.cy, o.r) : U.segRect(x1, y1, x2, y2, o.x, o.y, o.w, o.h);
        if (t >= 0 && t < best) { best = t; bo = o; }
      }
      if (!bo) return null;
      HIT.t = best; HIT.o = bo; return HIT;
    }
    isFree(x, y, r) {
      if (x < r || y < r || x > this.w - r || y > this.h - r) return false;
      const list = this.query(x, y, r);
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o.circle) { if (U.dist2(x, y, o.cx, o.cy) < (r + o.r) ** 2) return false; }
        else if (U.circleRectPush(x, y, r, o.x, o.y, o.w, o.h)) return false;
      }
      return true;
    }
    /* Boss'lar engelleri ezer */
    destroyInCircle(x, y, r, cb) {
      const list = this.query(x, y, r).slice();
      for (const o of list) {
        if (!o.alive) continue;
        const hit = o.circle ? U.dist2(x, y, o.cx, o.cy) < (r + o.r) ** 2 : !!U.circleRectPush(x, y, r, o.x, o.y, o.w, o.h);
        if (hit) { this.remove(o); if (cb) cb(o); }
      }
    }

    /* ---------------- Çizim ---------------- */
    _genChunk(cx, cy) {
      const c = U.makeCanvas(CH, CH), g = c.getContext('2d');
      const X = cx * CH, Y = cy * CH;
      g.translate(-X, -Y);
      g.fillStyle = this.pattern; g.fillRect(X, Y, CH, CH);
      for (const d of this.decals) {
        if (d.bx > X + CH || d.bx + d.bw < X || d.by > Y + CH || d.by + d.bh < Y) continue;
        DECAL_DRAW[d.k](g, d);
      }
      return { c, used: this.frame };
    }
    drawGround(ctx, v) {
      this.frame++;
      let budget = 3;
      const c0 = Math.max(0, Math.floor(v.x0 / CH)), c1 = Math.min(Math.ceil(this.w / CH) - 1, Math.floor(v.x1 / CH));
      const r0 = Math.max(0, Math.floor(v.y0 / CH)), r1 = Math.min(Math.ceil(this.h / CH) - 1, Math.floor(v.y1 / CH));
      for (let cy = r0; cy <= r1; cy++) {
        for (let cx = c0; cx <= c1; cx++) {
          const key = cy * 100 + cx;
          let ch = this.chunks.get(key);
          if (!ch && budget > 0) { budget--; ch = this._genChunk(cx, cy); this.chunks.set(key, ch); }
          if (ch) { ch.used = this.frame; ctx.drawImage(ch.c, cx * CH, cy * CH); }
          else { ctx.fillStyle = this.pattern; ctx.fillRect(cx * CH, cy * CH, CH, CH); }
        }
      }
      if (this.chunks.size > this.maxChunks) {
        let oldK = null, oldU = Infinity;
        for (const [k, ch] of this.chunks) if (ch.used < oldU) { oldU = ch.used; oldK = k; }
        if (oldK !== null) this.chunks.delete(oldK);
      }
    }
    drawBorder(ctx, v) {
      const W = this.w, H = this.h, B = 2000;
      ctx.fillStyle = '#060707';
      if (v.x0 < 0) ctx.fillRect(-B, -B, B, H + B * 2);
      if (v.x1 > W) ctx.fillRect(W, -B, B, H + B * 2);
      if (v.y0 < 0) ctx.fillRect(0, -B, W, B);
      if (v.y1 > H) ctx.fillRect(0, H, W, B);
      // beton çevre duvarı + tehlike şeridi
      ctx.fillStyle = '#34332f';
      ctx.fillRect(-34, -34, W + 68, 34); ctx.fillRect(-34, H, W + 68, 34);
      ctx.fillRect(-34, 0, 34, H); ctx.fillRect(W, 0, 34, H);
      ctx.fillStyle = this.hazardPat;
      ctx.fillRect(-12, -12, W + 24, 12); ctx.fillRect(-12, H, W + 24, 12);
      ctx.fillRect(-12, 0, 12, H); ctx.fillRect(W, 0, 12, H);
    }
    drawObstacles(ctx, v) {
      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        if (o.x > v.x1 || o.x + o.w < v.x0 || o.y > v.y1 || o.y + o.h < v.y0) continue;
        ctx.drawImage(o.spr, o.x - o.pad, o.y - o.pad);
        if (o.flash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          U.circ(ctx, o.cx, o.cy, o.r); ctx.fill();
        }
      }
    }
    getMini(S) {
      if (!this.miniDirty && this.miniCanvas) return this.miniCanvas;
      const c = this.miniCanvas || (this.miniCanvas = U.makeCanvas(S, S)), g = c.getContext('2d');
      const k = S / this.w;
      g.clearRect(0, 0, S, S);
      g.fillStyle = 'rgba(28,32,24,0.95)'; g.fillRect(0, 0, S, S);
      for (const d of this.decals) {
        if (d.k === 'road') { g.fillStyle = 'rgba(70,70,64,0.8)'; g.fillRect(d.x * k, d.y * k, d.w * k, d.h * k); }
        else if (d.k === 'pad') { g.fillStyle = 'rgba(60,60,56,0.8)'; g.fillRect(d.x * k, d.y * k, d.w * k, d.h * k); }
      }
      g.fillStyle = 'rgba(150,150,140,0.85)';
      for (const o of this.obstacles) g.fillRect(o.x * k, o.y * k, Math.max(1.2, o.w * k), Math.max(1.2, o.h * k));
      g.strokeStyle = 'rgba(201,154,26,0.7)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
      this.miniDirty = false;
      return c;
    }
  }

  MS.GameMap = GameMap;
})(window.MS);
