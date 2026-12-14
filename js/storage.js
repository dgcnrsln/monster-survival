/* Monster Survival — LocalStorage: ayarlar ve rekorlar */
(function (MS) {
  'use strict';
  const KEY_S = 'monsterSurvival.settings.v1';
  const KEY_R = 'monsterSurvival.records.v1';
  const DEF_S = { sfx: true, music: true, sfxVol: 0.75, musicVol: 0.5, shake: true, fx: 'high', fps: false };
  const DEF_R = () => ({ bestScore: 0, bestTime: 0, bestLevel: 0, bestKills: 0, bestBosses: 0, games: 0, runs: [] });

  function read(key) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* depolama kapalı olabilir */ }
  }

  MS.Storage = {
    loadSettings() { return Object.assign({}, DEF_S, read(KEY_S) || {}); },
    saveSettings(s) { write(KEY_S, s); },
    loadRecords() {
      const r = Object.assign(DEF_R(), read(KEY_R) || {});
      if (!Array.isArray(r.runs)) r.runs = [];
      return r;
    },
    /* Bir oyunu kaydeder; önceki rekorları ve kırılan rekorları döndürür */
    submit(run) {
      const r = this.loadRecords();
      const prev = { bestScore: r.bestScore, bestTime: r.bestTime, bestLevel: r.bestLevel, bestKills: r.bestKills };
      const res = {
        prev,
        newScore: run.score > r.bestScore,
        newTime: run.time > r.bestTime,
        newLevel: run.level > r.bestLevel,
        firstGame: r.games === 0,
      };
      r.games++;
      r.bestScore = Math.max(r.bestScore, run.score);
      r.bestTime = Math.max(r.bestTime, run.time);
      r.bestLevel = Math.max(r.bestLevel, run.level);
      r.bestKills = Math.max(r.bestKills, run.kills);
      r.bestBosses = Math.max(r.bestBosses, run.bosses);
      const entry = Object.assign({ date: Date.now() }, run);
      r.runs.push(entry);
      r.runs.sort((a, b) => b.score - a.score);
      r.runs = r.runs.slice(0, 10);
      res.rank = r.runs.indexOf(entry);
      write(KEY_R, r);
      res.records = r;
      return res;
    },
    resetRecords() { write(KEY_R, DEF_R()); },
  };
})(window.MS);
