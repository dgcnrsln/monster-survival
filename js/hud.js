/* Monster Survival — oyun içi HUD (DOM) ve mini harita */
(function (MS) {
  'use strict';
  const U = MS.U;
  const $ = id => document.getElementById(id);
  const IDS = ['hud', 'hpFill', 'hpGhost', 'hpText', 'shieldFill', 'dashFill', 'powerups', 'timeText', 'levelText', 'nextText', 'levelFill',
    'bossBar', 'bossName', 'bossTitle', 'bossFill', 'bossGhost', 'scoreText', 'killText', 'bestText', 'comboText', 'weaponName', 'ammoBox',
    'ammoMag', 'ammoRes', 'reloadBar', 'reloadFill', 'weaponSlots', 'announce', 'bossWarning', 'bwName', 'bwTitle', 'pickupFeed', 'minimap', 'fps'];

  const HUD = {
    init() {
      this.el = {};
      for (const id of IDS) this.el[id] = $(id);
      this.mm = this.el.minimap.getContext('2d');
      this.cache = {}; this.frame = 0; this.ghostHp = 1; this.ghostBoss = 1;
      this.timers = {};
      this.pu = {};
      for (const k of MS.POWERUPS) {
        const d = MS.DROPS[k];
        const row = document.createElement('div');
        row.className = 'pu hidden'; row.style.color = d.color;
        row.innerHTML = '<i>' + d.icon + '</i><span>' + d.name + '</span><div class="pbar"><b></b></div>';
        this.el.powerups.appendChild(row);
        this.pu[k] = { row, bar: row.querySelector('b'), on: false };
      }
    },
    show() { this.el.hud.classList.remove('hidden'); },
    hide() { this.el.hud.classList.add('hidden'); },
    reset() {
      this.cache = {}; this.ghostHp = 1; this.ghostBoss = 1;
      this.el.announce.className = 'announce';
      this.el.bossWarning.classList.add('hidden');
      this.el.bossBar.classList.add('hidden');
      this.el.pickupFeed.innerHTML = '';
      for (const k in this.timers) clearTimeout(this.timers[k]);
      this.best = MS.Storage.loadRecords().bestScore;
    },
    txt(key, el, v) { if (this.cache[key] !== v) { this.cache[key] = v; el.textContent = v; } },
    sty(key, el, prop, v) { if (this.cache[key] !== v) { this.cache[key] = v; el.style[prop] = v; } },
    cls(key, el, v) { if (this.cache[key] !== v) { this.cache[key] = v; el.className = v; } },

    update(w, dt, fps) {
      const el = this.el, p = w.player, C = MS.CFG.PLAYER;
      this.frame++;
      // Can
      const hpR = U.clamp(p.hp / p.maxHp, 0, 1);
      this.ghostHp = hpR > this.ghostHp ? hpR : Math.max(hpR, this.ghostHp - dt * 0.45);
      this.sty('hp', el.hpFill, 'width', (hpR * 100).toFixed(1) + '%');
      this.sty('hpg', el.hpGhost, 'width', (this.ghostHp * 100).toFixed(1) + '%');
      this.cls('hpc', el.hpFill, 'fill ' + (hpR > 0.6 ? 'ok' : hpR > 0.3 ? 'mid' : 'low'));
      this.txt('hpt', el.hpText, String(Math.ceil(p.hp)));
      this.sty('sh', el.shieldFill, 'width', p.pw.shield > 0 ? (p.pw.shield / MS.DROPS.shield.dur * 100).toFixed(1) + '%' : '0%');
      const dashR = U.clamp(1 - Math.max(0, p.dashCd) / C.dashCd, 0, 1);
      this.sty('dash', el.dashFill, 'width', (dashR * 100).toFixed(0) + '%');
      this.cls('dashc', el.dashFill, dashR >= 1 ? 'fill ready' : 'fill');
      // Güçlendirmeler
      for (const k of MS.POWERUPS) {
        const u = this.pu[k], v = p.pw[k];
        if (v > 0 !== u.on) { u.on = v > 0; u.row.classList.toggle('hidden', !u.on); }
        if (u.on) u.bar.style.width = (v / MS.DROPS[k].dur * 100).toFixed(1) + '%';
      }
      // Süre / seviye
      this.txt('time', el.timeText, U.fmtTime(w.time));
      this.txt('lvl', el.levelText, String(w.level));
      this.txt('next', el.nextText, U.fmtTime(w.levelDur - w.levelTime + 0.999));
      this.sty('lvlf', el.levelFill, 'width', (w.levelTime / w.levelDur * 100).toFixed(1) + '%');
      // Boss
      const b = w.bosses.find(o => o.dying <= 0) || w.bosses[0];
      if (b && !w.over) {
        this.cls('bb', el.bossBar, 'bossbar');
        this.txt('bn', el.bossName, b.name + (w.bosses.length > 1 ? '  ×' + w.bosses.length : ''));
        this.txt('bt', el.bossTitle, b.title + ' · SEVİYE ' + b.level);
        const r = U.clamp(b.hp / b.maxHp, 0, 1);
        this.ghostBoss = r > this.ghostBoss ? r : Math.max(r, this.ghostBoss - dt * 0.3);
        this.sty('bf', el.bossFill, 'width', (r * 100).toFixed(2) + '%');
        this.sty('bg', el.bossGhost, 'width', (this.ghostBoss * 100).toFixed(2) + '%');
        this.cls('be', el.bossFill.parentNode, b.enraged ? 'bar boss enraged' : 'bar boss');
      } else { this.cls('bb', el.bossBar, 'bossbar hidden'); this.ghostBoss = 1; }
      // Skor
      this.txt('score', el.scoreText, U.fmtNum(w.score));
      this.txt('kills', el.killText, U.fmtNum(w.kills));
      this.txt('best', el.bestText, U.fmtNum(Math.max(this.best || 0, w.score)));
      this.txt('combo', el.comboText, w.combo >= 3 ? 'x' + w.combo + ' KOMBO' : '');
      this.cls('comboc', el.comboText, w.combo >= 15 ? 'combo hot' : 'combo');
      // Silah
      const inst = p.wep, d = inst.def;
      this.txt('wn', el.weaponName, d.name);
      if (d.ammo) { this.txt('am', el.ammoMag, String(inst.ammo)); this.txt('ar', el.ammoRes, 'ÖZEL'); }
      else { this.txt('am', el.ammoMag, String(inst.mag)); this.txt('ar', el.ammoRes, d.infinite ? '∞' : String(inst.reserve)); }
      const empty = d.ammo ? inst.ammo <= 0 : inst.mag <= 0;
      this.cls('ab', el.ammoBox, empty ? 'ammo empty' : 'ammo');
      if (p.reloadT > 0 && d.reload) {
        this.cls('rb', el.reloadBar, 'bar reload');
        el.reloadFill.style.width = ((1 - p.reloadT / d.reload) * 100).toFixed(0) + '%';
      } else this.cls('rb', el.reloadBar, 'bar reload hidden');
      const sig = p.weapons.map(x => x.def.id).join(',') + '|' + p.cur;
      if (this.cache.slots !== sig) {
        this.cache.slots = sig;
        let html = '';
        for (let s = 1; s <= 7; s++) {
          const i = p.weapons.findIndex(x => x.def.slot === s);
          const def = Object.values(MS.WEAPONS).find(x => x.slot === s);
          html += '<div class="slot' + (i >= 0 ? ' has' : '') + (i === p.cur ? ' on' : '') + '">' + s + ' ' + (i >= 0 ? def.short : '') + '</div>';
        }
        el.weaponSlots.innerHTML = html;
      }
      if (this.frame % 3 === 0) this.drawMinimap(w);
      if (MS.settings.fps) { el.fps.classList.remove('hidden'); if (this.frame % 15 === 0) el.fps.textContent = fps + ' FPS · ' + w.enemies.length + ' CANAVAR'; }
      else el.fps.classList.add('hidden');
    },

    drawMinimap(w) {
      const g = this.mm, S = 170, k = S / w.w;
      g.clearRect(0, 0, S, S);
      g.drawImage(w.map.getMini(S), 0, 0);
      const c = w.cam, hw = c.vw / 2 / c.zoom, hh = c.vh / 2 / c.zoom;
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1;
      g.strokeRect((c.x - hw) * k, (c.y - hh) * k, hw * 2 * k, hh * 2 * k);
      for (const h of w.hazards) if (h.type === 'pool') { g.fillStyle = U.rgba('#a6ff2e', 0.4); g.beginPath(); g.arc(h.x * k, h.y * k, Math.max(1.5, h.r * k), 0, U.TAU); g.fill(); }
      for (const d of w.drops) { g.fillStyle = MS.DROPS[d.type].color; g.fillRect(d.x * k - 2, d.y * k - 2, 4, 4); }
      for (const e of w.enemies) {
        if (e.dying > 0) continue;
        g.fillStyle = e.flying ? '#c77dff' : '#ff4a3d';
        const s = e.r > 20 ? 3 : 2;
        g.fillRect(e.x * k - s / 2, e.y * k - s / 2, s, s);
      }
      const pulse = 4 + Math.sin(w.animT * 8) * 1.5;
      for (const b of w.bosses) {
        g.fillStyle = '#ff2a1a'; g.beginPath(); g.arc(b.x * k, b.y * k, pulse, 0, U.TAU); g.fill();
        g.strokeStyle = '#ffd0c8'; g.lineWidth = 1.5; g.stroke();
      }
      const p = w.player;
      g.save(); g.translate(p.x * k, p.y * k); g.rotate(p.angle);
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-2, 0); g.lineTo(-4, 4); g.closePath(); g.fill();
      g.restore();
    },

    announce(title, sub, color, dur) {
      const el = this.el.announce;
      el.innerHTML = '<div class="a-title" style="color:' + (color || '#f2b233') + '">' + title + '</div>' + (sub ? '<div class="a-sub">' + sub + '</div>' : '');
      el.className = 'announce';
      void el.offsetWidth;
      el.style.animationDuration = (dur || 2.4) + 's';
      el.className = 'announce show';
    },
    bossWarning(name, title) {
      const el = this.el.bossWarning;
      this.el.bwName.textContent = name; this.el.bwTitle.textContent = title;
      el.classList.remove('hidden');
      clearTimeout(this.timers.bw);
      this.timers.bw = setTimeout(() => el.classList.add('hidden'), 2700);
    },
    bossSpawned() { this.ghostBoss = 1; },
    hideBoss() { this.el.bossBar.classList.add('hidden'); },
    pickup(text, color, big) {
      const feed = this.el.pickupFeed;
      const d = document.createElement('div');
      d.className = 'pf' + (big ? ' big' : '');
      d.style.color = color; d.textContent = text;
      feed.appendChild(d);
      while (feed.children.length > 4) feed.removeChild(feed.firstChild);
      setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 1900);
    },
  };
  MS.HUD = HUD;
})(window.MS);
