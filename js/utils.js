/* Monster Survival — matematik / çizim yardımcıları ve uzamsal ızgara */
window.MS = window.MS || {};
(function (MS) {
  'use strict';
  const TAU = Math.PI * 2;
  const PUSH = { x: 0, y: 0 };

  const U = {
    TAU,
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    rand(a, b) { return a + Math.random() * (b - a); },
    randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    chance(p) { return Math.random() < p; },
    pick(a) { return a[(Math.random() * a.length) | 0]; },
    dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); },
    dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },
    wrapAngle(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; },
    turnTowards(cur, target, step) {
      const d = U.wrapAngle(target - cur);
      if (Math.abs(d) <= step) return target;
      return cur + Math.sign(d) * step;
    },
    weighted(list) {
      let total = 0;
      for (let i = 0; i < list.length; i++) total += list[i].w;
      let r = Math.random() * total;
      for (let i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) return list[i].item; }
      return list[list.length - 1].item;
    },
    easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
    fmtTime(s) {
      s = Math.max(0, Math.floor(s));
      const m = Math.floor(s / 60), ss = s % 60;
      return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
    },
    fmtNum(n) { return Math.floor(n).toLocaleString('tr-TR'); },

    /* Daire - AABB itme vektörü (paylaşılan nesne döner) */
    circleRectPush(cx, cy, r, rx, ry, rw, rh) {
      const nx = cx < rx ? rx : cx > rx + rw ? rx + rw : cx;
      const ny = cy < ry ? ry : cy > ry + rh ? ry + rh : cy;
      const dx = cx - nx, dy = cy - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) return null;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2), p = r - d;
        PUSH.x = dx / d * p; PUSH.y = dy / d * p; return PUSH;
      }
      const l = cx - rx, rr = rx + rw - cx, t = cy - ry, b = ry + rh - cy;
      const m = Math.min(l, rr, t, b);
      PUSH.x = 0; PUSH.y = 0;
      if (m === l) PUSH.x = -(l + r); else if (m === rr) PUSH.x = rr + r; else if (m === t) PUSH.y = -(t + r); else PUSH.y = b + r;
      return PUSH;
    },
    /* Doğru parçası - daire kesişimi: ilk temasın t değeri [0,1] veya -1 */
    segCircle(x1, y1, x2, y2, cx, cy, r) {
      const dx = x2 - x1, dy = y2 - y1, fx = x1 - cx, fy = y1 - cy;
      const c = fx * fx + fy * fy - r * r;
      if (c <= 0) return 0;
      const a = dx * dx + dy * dy;
      if (a < 1e-9) return -1;
      const b = 2 * (fx * dx + fy * dy);
      let disc = b * b - 4 * a * c;
      if (disc < 0) return -1;
      disc = Math.sqrt(disc);
      const t = (-b - disc) / (2 * a);
      return t >= 0 && t <= 1 ? t : -1;
    },
    /* Doğru parçası - AABB (slab yöntemi) */
    segRect(x1, y1, x2, y2, rx, ry, rw, rh) {
      let tmin = 0, tmax = 1;
      const dx = x2 - x1, dy = y2 - y1;
      if (Math.abs(dx) < 1e-9) { if (x1 < rx || x1 > rx + rw) return -1; }
      else {
        let t1 = (rx - x1) / dx, t2 = (rx + rw - x1) / dx;
        if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
        if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      if (Math.abs(dy) < 1e-9) { if (y1 < ry || y1 > ry + rh) return -1; }
      else {
        let t1 = (ry - y1) / dy, t2 = (ry + rh - y1) / dy;
        if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
        if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      return tmin;
    },
    pointSegDist2(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
      let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x1 + dx * t - px, qy = y1 + dy * t - py;
      return qx * qx + qy * qy;
    },

    /* Çizim kısayolları */
    roundRect(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },
    ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU); },
    circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.abs(r), 0, TAU); },
    tri(ctx, x1, y1, x2, y2, x3, y3) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); },
    makeCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
      return c;
    },
    rgba(hex, a) {
      if (!hex || hex[0] !== '#') return hex;
      let h = hex.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    },
  };
  MS.U = U;

  /* Düşmanlar için uzamsal hash ızgarası — her karede yeniden doldurulur */
  class SpatialGrid {
    constructor(w, h, cell) {
      this.cell = cell;
      this.cols = Math.ceil(w / cell) + 1;
      this.rows = Math.ceil(h / cell) + 1;
      this.cells = [];
      for (let i = 0; i < this.cols * this.rows; i++) this.cells.push([]);
      this.used = [];
    }
    clear() {
      for (let i = 0; i < this.used.length; i++) this.cells[this.used[i]].length = 0;
      this.used.length = 0;
    }
    insert(e) {
      let cx = Math.floor(e.x / this.cell), cy = Math.floor(e.y / this.cell);
      cx = cx < 0 ? 0 : cx >= this.cols ? this.cols - 1 : cx;
      cy = cy < 0 ? 0 : cy >= this.rows ? this.rows - 1 : cy;
      const i = cy * this.cols + cx;
      const c = this.cells[i];
      if (c.length === 0) this.used.push(i);
      c.push(e);
    }
    query(x, y, r, out) {
      out.length = 0;
      const cs = this.cell;
      let x0 = Math.floor((x - r) / cs), x1 = Math.floor((x + r) / cs);
      let y0 = Math.floor((y - r) / cs), y1 = Math.floor((y + r) / cs);
      if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0;
      if (x1 >= this.cols) x1 = this.cols - 1; if (y1 >= this.rows) y1 = this.rows - 1;
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const c = this.cells[cy * this.cols + cx];
          for (let k = 0; k < c.length; k++) out.push(c[k]);
        }
      }
      return out;
    }
  }
  MS.SpatialGrid = SpatialGrid;
})(window.MS);
