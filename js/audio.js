/* Monster Survival — Web Audio ile tamamen sentezlenmiş ses efektleri ve prosedürel müzik */
(function (MS) {
  'use strict';

  // Aynı sesin üst üste binmesini engellemek için minimum aralıklar (ms)
  const THROTTLE = {
    rifle: 40, mg: 40, pistol: 50, laser: 70, flame: 80, hit: 28, armorHit: 45, enemyDie: 35, growl: 300,
    explosion: 70, explosionSmall: 45, playerHurt: 110, bite: 90, spit: 80, bossShootSoft: 70, empty: 150,
    dropSpawn: 200, fuse: 120, flyerDive: 200, leap: 150, crash: 90, shieldHit: 90, rockLand: 60, uiHover: 40,
  };

  const SFX = {
    pistol() { this._noise({ dur: 0.08, vol: 0.32, ft: 'bandpass', f: 2200, f2: 700, q: 0.8 }); this._tone({ type: 'square', f: 240, f2: 70, dur: 0.07, vol: 0.14 }); },
    rifle() { this._noise({ dur: 0.07, vol: 0.3, ft: 'bandpass', f: 2600, f2: 600, q: 0.7 }); this._tone({ type: 'sawtooth', f: 170, f2: 55, dur: 0.06, vol: 0.16 }); },
    mg() { this._noise({ dur: 0.08, vol: 0.32, ft: 'lowpass', f: 3000, f2: 500 }); this._tone({ type: 'sawtooth', f: 130, f2: 45, dur: 0.07, vol: 0.18 }); },
    shotgun() { this._noise({ dur: 0.28, vol: 0.6, ft: 'lowpass', f: 3500, f2: 250 }); this._tone({ type: 'sine', f: 130, f2: 38, dur: 0.22, vol: 0.5 }); this._noise({ dur: 0.05, vol: 0.25, ft: 'highpass', f: 900, delay: 0.32 }); },
    rocket() { this._noise({ dur: 0.45, vol: 0.38, ft: 'bandpass', f: 600, f2: 2500, q: 1.2 }); this._tone({ type: 'sawtooth', f: 260, f2: 90, dur: 0.3, vol: 0.14 }); },
    laser() { this._tone({ type: 'sawtooth', f: 1320, f2: 1180, dur: 0.08, vol: 0.06 }); this._tone({ type: 'sine', f: 2640, f2: 2500, dur: 0.08, vol: 0.05 }); },
    flame() { this._noise({ dur: 0.14, vol: 0.16, ft: 'lowpass', f: 1400, f2: 600 }); },
    empty() { this._tone({ type: 'square', f: 1100, dur: 0.03, vol: 0.08 }); },
    reload() { this._tone({ type: 'square', f: 700, dur: 0.03, vol: 0.08 }); this._noise({ dur: 0.05, vol: 0.14, ft: 'highpass', f: 2000, delay: 0.12 }); this._tone({ type: 'square', f: 500, dur: 0.04, vol: 0.09, delay: 0.32 }); },
    reloadDone() { this._tone({ type: 'square', f: 900, dur: 0.03, vol: 0.09 }); this._noise({ dur: 0.04, vol: 0.12, ft: 'highpass', f: 3000, delay: 0.04 }); },
    switch() { this._noise({ dur: 0.05, vol: 0.12, ft: 'highpass', f: 1800 }); this._tone({ type: 'square', f: 400, dur: 0.03, vol: 0.06, delay: 0.05 }); },
    hit() { this._tone({ type: 'triangle', f: 320, f2: 110, dur: 0.06, vol: 0.13 }); this._noise({ dur: 0.04, vol: 0.08, ft: 'lowpass', f: 900 }); },
    armorHit() { this._tone({ type: 'square', f: 1500, f2: 900, dur: 0.05, vol: 0.06 }); this._tone({ type: 'triangle', f: 2300, f2: 1800, dur: 0.07, vol: 0.05 }); },
    enemyDie() { this._noise({ dur: 0.22, vol: 0.24, ft: 'lowpass', f: 900, f2: 150 }); this._tone({ type: 'sawtooth', f: 190 + Math.random() * 60, f2: 45, dur: 0.22, vol: 0.1, lp: 900 }); },
    growl() { const f = 70 + Math.random() * 40; this._tone({ type: 'sawtooth', f, f2: f * 0.7, dur: 0.6, vol: 0.07, lp: 420, at: 0.08 }); this._tone({ type: 'sawtooth', f: f * 1.02, f2: f * 0.66, dur: 0.6, vol: 0.05, lp: 380, at: 0.1 }); },
    bite() { this._noise({ dur: 0.07, vol: 0.18, ft: 'bandpass', f: 1500, q: 2 }); },
    explosion() { this._noise({ dur: 1.0, vol: 0.75, ft: 'lowpass', f: 1600, f2: 90 }); this._tone({ type: 'sine', f: 95, f2: 28, dur: 0.7, vol: 0.6 }); this._noise({ dur: 0.12, vol: 0.4, ft: 'highpass', f: 1800 }); },
    explosionSmall() { this._noise({ dur: 0.35, vol: 0.35, ft: 'lowpass', f: 1800, f2: 200 }); this._tone({ type: 'sine', f: 120, f2: 45, dur: 0.25, vol: 0.28 }); },
    pickup() { [660, 880, 1320].forEach((f, i) => this._tone({ type: 'triangle', f, dur: 0.1, vol: 0.16, delay: i * 0.055 })); },
    heal() { this._tone({ type: 'sine', f: 440, f2: 990, dur: 0.35, vol: 0.18 }); [880, 1320].forEach((f, i) => this._tone({ type: 'triangle', f, dur: 0.12, vol: 0.1, delay: 0.1 + i * 0.08 })); },
    powerup() { [523, 659, 784, 1046].forEach((f, i) => this._tone({ type: 'square', f, dur: 0.1, vol: 0.08, delay: i * 0.06, lp: 3000 })); this._tone({ type: 'sine', f: 1046, f2: 2093, dur: 0.4, vol: 0.08, delay: 0.24 }); },
    weaponPickup() { this._noise({ dur: 0.1, vol: 0.2, ft: 'highpass', f: 1500 }); [392, 523, 784].forEach((f, i) => this._tone({ type: 'sawtooth', f, dur: 0.16, vol: 0.09, delay: 0.08 + i * 0.08, lp: 2500 })); },
    dropSpawn() { this._tone({ type: 'sine', f: 1400, f2: 700, dur: 0.25, vol: 0.06 }); },
    playerHurt() { this._tone({ type: 'sawtooth', f: 220, f2: 85, dur: 0.18, vol: 0.22, lp: 1500 }); this._noise({ dur: 0.1, vol: 0.18, ft: 'lowpass', f: 1200 }); },
    shieldHit() { this._tone({ type: 'sine', f: 980, f2: 600, dur: 0.14, vol: 0.14 }); this._tone({ type: 'triangle', f: 1960, f2: 1200, dur: 0.1, vol: 0.06 }); },
    dash() { this._noise({ dur: 0.18, vol: 0.16, ft: 'bandpass', f: 400, f2: 2000, q: 1.5 }); },
    fuse() { this._tone({ type: 'square', f: 880, dur: 0.06, vol: 0.06 }); this._tone({ type: 'square', f: 880, dur: 0.06, vol: 0.06, delay: 0.15 }); this._tone({ type: 'square', f: 1200, dur: 0.06, vol: 0.07, delay: 0.3 }); },
    spit() { this._noise({ dur: 0.16, vol: 0.16, ft: 'bandpass', f: 700, q: 2 }); this._tone({ type: 'sine', f: 420, f2: 160, dur: 0.14, vol: 0.12 }); },
    flyerDive() { this._tone({ type: 'sawtooth', f: 600, f2: 1300, dur: 0.25, vol: 0.05, lp: 2500 }); },
    leap() { this._tone({ type: 'sawtooth', f: 300, f2: 700, dur: 0.18, vol: 0.07, lp: 2000 }); this._noise({ dur: 0.1, vol: 0.1, ft: 'bandpass', f: 1200 }); },
    crash() { this._noise({ dur: 0.3, vol: 0.3, ft: 'lowpass', f: 1200, f2: 200 }); this._tone({ type: 'square', f: 140, f2: 60, dur: 0.15, vol: 0.1, lp: 800 }); },
    rockLand() { this._noise({ dur: 0.4, vol: 0.4, ft: 'lowpass', f: 900, f2: 80 }); this._tone({ type: 'sine', f: 80, f2: 30, dur: 0.35, vol: 0.4 }); },
    bossWarning() {
      for (let i = 0; i < 5; i++) {
        this._tone({ type: 'square', f: 440, dur: 0.24, vol: 0.09, delay: i * 0.5, lp: 2000 });
        this._tone({ type: 'square', f: 330, dur: 0.24, vol: 0.09, delay: i * 0.5 + 0.25, lp: 2000 });
      }
      this._tone({ type: 'sawtooth', f: 55, dur: 2.6, vol: 0.12, lp: 300, at: 0.3 });
    },
    bossRoar() {
      const f = 62 + Math.random() * 12;
      [1, 1.013, 0.987, 1.5].forEach((m, i) => this._tone({ type: 'sawtooth', f: f * m * 1.3, f2: f * m * 0.7, dur: 1.5, vol: i === 3 ? 0.05 : 0.13, lp: 650, at: 0.12 }));
      this._noise({ dur: 1.3, vol: 0.26, ft: 'bandpass', f: 500, f2: 200, q: 1, at: 0.1 });
    },
    bossGrowl() { this._tone({ type: 'sawtooth', f: 85, f2: 60, dur: 0.6, vol: 0.14, lp: 500, at: 0.05 }); this._noise({ dur: 0.5, vol: 0.12, ft: 'bandpass', f: 400, q: 1 }); },
    bossSlam() { this._noise({ dur: 0.8, vol: 0.7, ft: 'lowpass', f: 900, f2: 60 }); this._tone({ type: 'sine', f: 70, f2: 22, dur: 0.7, vol: 0.75 }); },
    bossCharge() { this._tone({ type: 'sawtooth', f: 110, f2: 220, dur: 0.5, vol: 0.12, lp: 900 }); this._noise({ dur: 0.6, vol: 0.2, ft: 'bandpass', f: 300, f2: 900 }); },
    bossThrow() { this._noise({ dur: 0.25, vol: 0.18, ft: 'bandpass', f: 300, f2: 900, q: 1 }); },
    bossShoot() { this._tone({ type: 'square', f: 320, f2: 120, dur: 0.22, vol: 0.12, lp: 1500 }); this._noise({ dur: 0.2, vol: 0.14, ft: 'bandpass', f: 900, q: 1 }); },
    bossShootSoft() { this._tone({ type: 'square', f: 520, f2: 260, dur: 0.08, vol: 0.05, lp: 1800 }); },
    bossDeath() {
      this._noise({ dur: 2.4, vol: 0.7, ft: 'lowpass', f: 1400, f2: 60, at: 0.05 });
      this._tone({ type: 'sawtooth', f: 160, f2: 25, dur: 2.2, vol: 0.2, lp: 700 });
      this._tone({ type: 'sine', f: 60, f2: 20, dur: 2.0, vol: 0.6 });
    },
    levelUp() { [392, 523, 659, 784].forEach((f, i) => this._tone({ type: 'triangle', f, dur: 0.22, vol: 0.16, delay: i * 0.1 })); this._tone({ type: 'sawtooth', f: 784, dur: 0.6, vol: 0.06, delay: 0.4, lp: 2000 }); },
    start() { this._tone({ type: 'sawtooth', f: 110, f2: 55, dur: 0.8, vol: 0.18, lp: 800 }); this._noise({ dur: 0.6, vol: 0.2, ft: 'bandpass', f: 300, f2: 1500 }); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => this._tone({ type: 'sawtooth', f, f2: f * 0.97, dur: 0.45, vol: 0.12, delay: i * 0.32, lp: 1200 })); this._tone({ type: 'sine', f: 65, dur: 1.8, vol: 0.3, delay: 1.0 }); },
    newRecord() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this._tone({ type: 'square', f, dur: 0.14, vol: 0.09, delay: i * 0.11, lp: 3500 })); this._tone({ type: 'triangle', f: 1046, dur: 0.9, vol: 0.12, delay: 0.8 }); },
    horde() { this._tone({ type: 'sawtooth', f: 98, dur: 1.2, vol: 0.13, lp: 700, at: 0.15 }); this._tone({ type: 'sawtooth', f: 147, dur: 1.2, vol: 0.09, lp: 700, at: 0.15, delay: 0.1 }); },
    uiClick() { this._tone({ type: 'square', f: 620, dur: 0.04, vol: 0.07, lp: 2500 }); },
    uiHover() { this._tone({ type: 'sine', f: 980, dur: 0.03, vol: 0.03 }); },
  };

  class AudioSys {
    constructor() {
      this.ctx = null;
      this.sfxOn = true; this.musicOn = true; this.sfxVol = 0.75; this.musicVol = 0.5;
      this.last = Object.create(null);
      this.mode = 'menu'; this.timer = null; this.step = 0; this.nextT = 0;
    }
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.out = ctx.createDynamicsCompressor();
      this.out.threshold.value = -12; this.out.knee.value = 10; this.out.ratio.value = 5;
      this.out.attack.value = 0.003; this.out.release.value = 0.2;
      this.out.connect(ctx.destination);
      this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.out);
      this.musicBus = ctx.createGain(); this.musicBus.connect(this.out);
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.apply();
      this._syncMusic();
    }
    configure(s) {
      this.sfxOn = !!s.sfx; this.musicOn = !!s.music; this.sfxVol = s.sfxVol; this.musicVol = s.musicVol;
      this.apply(); this._syncMusic();
    }
    apply() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.sfxBus.gain.setTargetAtTime(this.sfxOn ? this.sfxVol : 0, t, 0.02);
      this.musicBus.gain.setTargetAtTime(this.musicOn ? this.musicVol * 0.5 : 0, t, 0.08);
    }
    setMode(m) { this.mode = m; }

    play(name, vol) {
      if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
      const th = THROTTLE[name];
      if (th) {
        const now = performance.now();
        if (now - (this.last[name] || 0) < th) return;
        this.last[name] = now;
      }
      const fn = SFX[name];
      if (fn) fn.call(this, vol || 1);
    }

    _tone(o) {
      const c = this.ctx;
      const t = o.when !== undefined ? o.when : c.currentTime + (o.delay || 0);
      const osc = c.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + o.dur);
      const g = c.createGain();
      const a = o.at || 0.005;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      let node = osc;
      if (o.lp) {
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.8;
        osc.connect(f); node = f;
      }
      node.connect(g); g.connect(o.dest || this.sfxBus);
      osc.start(t); osc.stop(t + o.dur + 0.05);
    }
    _noise(o) {
      const c = this.ctx;
      const t = o.when !== undefined ? o.when : c.currentTime + (o.delay || 0);
      const src = c.createBufferSource(); src.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass';
      f.frequency.setValueAtTime(o.f || 2000, t);
      if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
      f.Q.value = o.q || 0.7;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), t + (o.at || 0.003));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      src.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus);
      src.start(t, Math.random() * 1.2); src.stop(t + o.dur + 0.05);
    }

    /* ---------- Prosedürel müzik (lookahead sıralayıcı) ---------- */
    _syncMusic() {
      if (!this.ctx) return;
      if (this.musicOn && !this.timer) {
        this.nextT = this.ctx.currentTime + 0.1; this.step = 0;
        this.timer = setInterval(() => this._sched(), 30);
      } else if (!this.musicOn && this.timer) {
        clearInterval(this.timer); this.timer = null;
      }
    }
    _sched() {
      const c = this.ctx;
      if (c.state !== 'running') return;
      if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
      const bpm = this.mode === 'boss' ? 122 : this.mode === 'game' ? 104 : 80;
      const spb = 60 / bpm / 4;
      while (this.nextT < c.currentTime + 0.15) {
        this._step(this.step, this.nextT);
        this.nextT += spb;
        this.step = (this.step + 1) % 64;
      }
    }
    _step(s, t) {
      const D = this.musicBus, m = this.mode;
      const bar = (s / 16) | 0, st = s % 16;
      const roots = [55, 43.65, 49, 41.2]; // A F G E
      const root = roots[bar];
      const chord = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]][bar];
      if (m === 'menu') {
        if (st === 0) {
          chord.forEach((f, i) => {
            this._tone({ type: 'sawtooth', f: f * 0.5, dur: 3.0, vol: 0.035, lp: 700, at: 0.8, when: t + i * 0.02, dest: D });
            this._tone({ type: 'sawtooth', f: f * 0.5 * 1.006, dur: 3.0, vol: 0.03, lp: 600, at: 0.9, when: t, dest: D });
          });
        }
        if (st === 0 || st === 8) this._tone({ type: 'sine', f: root, dur: 1.2, vol: 0.22, when: t, dest: D, at: 0.02 });
        if (st === 6 && (bar === 1 || bar === 3)) this._tone({ type: 'triangle', f: chord[2] * 2, dur: 1.4, vol: 0.04, when: t, dest: D });
        return;
      }
      const boss = m === 'boss';
      // Davul
      if (st === 0 || st === 8 || (boss && (st === 4 || st === 12)) || st === 10 && bar === 3) {
        this._tone({ type: 'sine', f: 150, f2: 40, dur: 0.28, vol: 0.55, when: t, dest: D });
      }
      if (st === 4 || st === 12) {
        this._noise({ dur: 0.16, vol: 0.2, ft: 'bandpass', f: 1800, q: 0.8, when: t, dest: D });
        this._tone({ type: 'triangle', f: 190, f2: 120, dur: 0.08, vol: 0.12, when: t, dest: D });
      }
      if (st % 2 === 1 || boss) this._noise({ dur: 0.035, vol: st % 4 === 2 ? 0.06 : 0.035, ft: 'highpass', f: 7000, when: t, dest: D });
      // Bas
      const bassPat = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0];
      if (bassPat[st]) {
        const f = st === 13 || st === 14 ? root * 2 : root;
        this._tone({ type: 'sawtooth', f, dur: 0.22, vol: 0.18, lp: boss ? 900 : 520, q: 4, when: t, dest: D });
      }
      // Pad
      if (st === 0) chord.forEach(f => this._tone({ type: 'triangle', f: f * 0.5, dur: 2.2, vol: 0.025, at: 0.4, when: t, dest: D }));
      // Boss arpejı
      if (boss && st % 2 === 0) {
        const f = chord[(st / 2) % 3] * 2;
        this._tone({ type: 'square', f, dur: 0.1, vol: 0.03, lp: 2200, when: t, dest: D });
      }
    }
  }

  MS.Audio = new AudioSys();
})(window.MS);
