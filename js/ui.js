/* Monster Survival — menüler, ayarlar, rekorlar, oyun sonu ekranı */
(function (MS) {
  'use strict';
  const U = MS.U;
  const $ = id => document.getElementById(id);

  const UI = {
    init(game) {
      this.game = game;
      this.screens = { main: $('mainMenu'), records: $('recordsScreen'), settings: $('settingsScreen'), controls: $('controlsScreen'), pause: $('pauseMenu'), gameover: $('gameOver') };
      this.current = null; this.returnTo = 'main';
      document.addEventListener('click', e => {
        const b = e.target.closest('[data-action]');
        if (b) { MS.Audio.init(); MS.Audio.play('uiClick'); this.action(b.dataset.action); return; }
        const t = e.target.closest('[data-setting]');
        if (t) { MS.Audio.init(); MS.Audio.play('uiClick'); this.toggleSetting(t.dataset.setting); }
      });
      document.addEventListener('mouseover', e => { if (e.target.closest && e.target.closest('.btn')) MS.Audio.play('uiHover'); });
      document.querySelectorAll('[data-range]').forEach(inp => {
        inp.addEventListener('input', () => {
          MS.settings[inp.dataset.range] = inp.value / 100;
          this.applySettings();
        });
        inp.addEventListener('change', () => MS.Audio.play('pickup'));
      });
      this.syncSettings();
    },

    action(a) {
      const g = this.game;
      switch (a) {
        case 'start': case 'restart': g.startGame(); break;
        case 'records': this.returnTo = this.current; this.open('records'); break;
        case 'settings': this.returnTo = this.current; this.open('settings'); break;
        case 'controls': this.returnTo = this.current; this.open('controls'); break;
        case 'back': this.open(this.returnTo === 'pause' ? 'pause' : this.returnTo === 'gameover' ? 'gameover' : 'main'); break;
        case 'toggleSfx': this.toggleSetting('sfx'); break;
        case 'toggleMusic': this.toggleSetting('music'); break;
        case 'resume': g.resume(); break;
        case 'mainmenu': g.toMenu(); break;
        case 'resetRecords': {
          const btn = $('resetBtn');
          if (!btn.classList.contains('confirm')) {
            btn.classList.add('confirm'); btn.textContent = 'EMİN MİSİN? TEKRAR TIKLA';
            clearTimeout(this.resetT);
            this.resetT = setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = 'REKORLARI SIFIRLA'; }, 3000);
          } else {
            MS.Storage.resetRecords();
            btn.classList.remove('confirm'); btn.textContent = 'REKORLAR SIFIRLANDI';
            this.renderRecords(); this.refreshMenu();
          }
          break;
        }
      }
    },
    open(name) {
      for (const k in this.screens) this.screens[k].classList.add('hidden');
      this.current = name || null;
      if (!name) return;
      this.screens[name].classList.remove('hidden');
      if (name === 'records') this.renderRecords();
      if (name === 'main') this.refreshMenu();
      if (name === 'settings') this.syncSettings();
      if (name !== 'gameover') $('confetti').innerHTML = '';
    },
    hideAll() { this.open(null); },

    toggleSetting(key) {
      const s = MS.settings;
      if (key === 'fx') s.fx = s.fx === 'high' ? 'low' : 'high';
      else s[key] = !s[key];
      this.applySettings();
    },
    applySettings() {
      MS.Storage.saveSettings(MS.settings);
      MS.Audio.configure(MS.settings);
      this.syncSettings();
    },
    syncSettings() {
      const s = MS.settings;
      document.querySelectorAll('[data-setting]').forEach(b => {
        const k = b.dataset.setting;
        if (k === 'fx') { b.textContent = s.fx === 'high' ? 'YÜKSEK' : 'DÜŞÜK'; b.classList.toggle('on', s.fx === 'high'); }
        else { b.textContent = s[k] ? 'AÇIK' : 'KAPALI'; b.classList.toggle('on', !!s[k]); }
      });
      document.querySelectorAll('[data-range]').forEach(inp => { inp.value = Math.round(s[inp.dataset.range] * 100); });
      $('qSfx').textContent = 'SES: ' + (s.sfx ? 'AÇIK' : 'KAPALI');
      $('qMusic').textContent = 'MÜZİK: ' + (s.music ? 'AÇIK' : 'KAPALI');
    },
    refreshMenu() {
      const r = MS.Storage.loadRecords();
      $('mBestScore').textContent = U.fmtNum(r.bestScore);
      $('mBestTime').textContent = U.fmtTime(r.bestTime);
      $('mBestLevel').textContent = r.bestLevel;
      $('mGames').textContent = r.games;
    },
    renderRecords() {
      const r = MS.Storage.loadRecords();
      $('rBestScore').textContent = U.fmtNum(r.bestScore);
      $('rBestTime').textContent = U.fmtTime(r.bestTime);
      $('rBestLevel').textContent = r.bestLevel;
      $('rBestKills').textContent = U.fmtNum(r.bestKills);
      const body = $('recordsBody');
      if (!r.runs.length) { body.innerHTML = '<tr><td colspan="7" class="empty">HENÜZ KAYIT YOK — İLK OYUNUNU OYNA</td></tr>'; return; }
      body.innerHTML = r.runs.map((x, i) => {
        const d = new Date(x.date);
        const ds = d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        return '<tr><td>' + (i + 1) + '</td><td>' + U.fmtNum(x.score) + '</td><td>' + U.fmtTime(x.time) + '</td><td>' + x.level + '</td><td>' + x.kills + '</td><td>' + x.bosses + '</td><td>' + ds + '</td></tr>';
      }).join('');
    },
    showGameOver(run, res) {
      $('goScore').textContent = U.fmtNum(run.score);
      $('goTime').textContent = U.fmtTime(run.time);
      $('goLevel').textContent = run.level;
      $('goKills').textContent = U.fmtNum(run.kills);
      $('goBosses').textContent = run.bosses;
      $('goCombo').textContent = 'x' + run.maxCombo;
      $('goAcc').textContent = run.accuracy + '%';
      $('goPrevScore').textContent = U.fmtNum(res.prev.bestScore);
      $('goPrevTime').textContent = U.fmtTime(res.prev.bestTime);
      const isRec = (res.newScore || res.newTime) && !res.firstGame;
      const verdict = $('goVerdict');
      if (res.firstGame) { verdict.textContent = 'İLK REKORUN KAYDEDİLDİ — ŞİMDİ ONU GEÇ!'; verdict.className = 'verdict win'; }
      else if (res.newScore && res.newTime) { verdict.textContent = 'SKOR VE SÜRE REKORU KIRILDI!'; verdict.className = 'verdict win'; }
      else if (res.newScore) { verdict.textContent = 'YENİ SKOR REKORU! (+' + U.fmtNum(run.score - res.prev.bestScore) + ')'; verdict.className = 'verdict win'; }
      else if (res.newTime) { verdict.textContent = 'YENİ HAYATTA KALMA REKORU!'; verdict.className = 'verdict win'; }
      else { verdict.textContent = 'REKORA ' + U.fmtNum(res.prev.bestScore - run.score) + ' PUAN KALDI'; verdict.className = 'verdict'; }
      $('newRecord').classList.toggle('hidden', !isRec);
      this.open('gameover');
      if (isRec) this.confetti();
    },
    confetti() {
      const box = $('confetti');
      box.innerHTML = '';
      const cols = ['#f2b233', '#ff3b30', '#9fd356', '#57d0ff', '#ffffff', '#d65cff'];
      for (let i = 0; i < 90; i++) {
        const s = document.createElement('span');
        s.style.left = Math.random() * 100 + 'vw';
        s.style.background = U.pick(cols);
        s.style.animationDuration = U.rand(2.2, 4.5) + 's';
        s.style.animationDelay = U.rand(0, 1.2) + 's';
        s.style.transform = 'rotate(' + U.rand(0, 360) + 'deg)';
        box.appendChild(s);
      }
      setTimeout(() => { box.innerHTML = ''; }, 6500);
    },
  };
  MS.UI = UI;
})(window.MS);
