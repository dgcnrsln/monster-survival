/* Monster Survival — ana döngü ve oyun durum makinesi */
(function (MS) {
  'use strict';

  const Game = {
    state: 'menu',
    init() {
      MS.settings = MS.Storage.loadSettings();
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      MS.Input.init(this.canvas);
      MS.Audio.configure(MS.settings);
      MS.HUD.init();
      MS.UI.init(this);
      this.resize();
      window.addEventListener('resize', () => this.resize());
      const unlock = () => {
        MS.Audio.init(); MS.Audio.configure(MS.settings);
        MS.Audio.setMode(this.state === 'playing' ? (this.world.bosses.length ? 'boss' : 'game') : 'menu');
        window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pause(); });
      window.addEventListener('blur', () => { if (this.state === 'playing') this.pause(); });
      this.world = new MS.World({ demo: true });
      MS.UI.open('main');
      this.fps = 60; this.fpsAcc = 0; this.fpsN = 0;
      this.last = performance.now();
      requestAnimationFrame(t => this.loop(t));
    },
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.dpr = dpr; this.vw = window.innerWidth; this.vh = window.innerHeight;
      this.canvas.width = Math.round(this.vw * dpr); this.canvas.height = Math.round(this.vh * dpr);
    },
    startGame() {
      MS.Audio.init();
      MS.HUD.reset(); MS.HUD.show();
      this.world = new MS.World({ demo: false });
      this.state = 'playing'; this.goShown = false;
      MS.Input.mouse.down = false;
      MS.UI.hideAll();
      this.canvas.classList.add('playing');
      MS.Audio.setMode('game');
      MS.Audio.play('start');
    },
    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      MS.UI.open('pause');
      this.canvas.classList.remove('playing');
    },
    resume() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
      MS.UI.hideAll();
      MS.Input.mouse.down = false;
      this.canvas.classList.add('playing');
      this.last = performance.now();
    },
    toMenu() {
      this.state = 'menu';
      MS.HUD.hide();
      this.world = new MS.World({ demo: true });
      MS.UI.open('main');
      this.canvas.classList.remove('playing');
      MS.Audio.setMode('menu');
    },
    gameOver() {
      this.state = 'gameover';
      const w = this.world;
      const run = {
        score: Math.floor(w.score), time: Math.floor(w.time), level: w.level, kills: w.kills, bosses: w.bossKills,
        maxCombo: w.stats.maxCombo, accuracy: w.stats.shots ? Math.min(100, Math.round(w.stats.hits / w.stats.shots * 100)) : 0,
      };
      const res = MS.Storage.submit(run);
      MS.HUD.hide();
      MS.UI.showGameOver(run, res);
      this.canvas.classList.remove('playing');
      MS.Audio.play((res.newScore || res.newTime) && !res.firstGame ? 'newRecord' : 'gameOver');
      MS.Audio.setMode('menu');
    },
    loop(ts) {
      let dt = (ts - this.last) / 1000;
      this.last = ts;
      if (!(dt > 0)) dt = 0.016;
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc >= 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
      dt = Math.min(dt, 0.05);
      const I = MS.Input, UI = MS.UI;
      if (I.wasPressed('Escape') || I.wasPressed('KeyP')) {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused' && UI.current === 'pause') this.resume();
        else if (UI.current === 'settings' || UI.current === 'controls' || UI.current === 'records') UI.action('back');
      }
      if (I.wasPressed('Enter') && (UI.current === 'main' || UI.current === 'gameover')) this.startGame();
      if (this.state !== 'paused') this.world.update(dt);
      if (this.state === 'playing' && this.world.over && this.world.deathT > 2.0 && !this.goShown) { this.goShown = true; this.gameOver(); }
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.world.render(ctx, this.vw, this.vh, this.state === 'playing');
      if (this.state === 'playing' || this.state === 'paused') MS.HUD.update(this.world, dt, this.fps);
      I.endFrame();
      requestAnimationFrame(t => this.loop(t));
    },
  };

  MS.Game = Game;
  window.addEventListener('DOMContentLoaded', () => Game.init());
})(window.MS);
