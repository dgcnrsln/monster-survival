/* Monster Survival — tüm oyun verisi (silahlar, canavarlar, droplar, zorluk eğrisi) */
(function (MS) {
  'use strict';

  MS.CFG = {
    WORLD_W: 3600,
    WORLD_H: 3600,
    PLAYER: { r: 15, speed: 245, maxHp: 100, accel: 14, dashSpeed: 760, dashTime: 0.17, dashCd: 1.5, pickupR: 30, magnetR: 115 },
    LEVEL: { firstDuration: 50, step: 8, maxDuration: 105, bossDelay: 3.2 },
    DROP_LIFE: 16,
    MAX_DROPS: 12,
    COMBO_WINDOW: 2.2,
    TIME_SCORE: 5, // saniye başına (seviye ile çarpılır)
  };

  /*
   * Silah altyapısı: kind = bullet | rocket | beam | flame
   * mag+reload -> şarjörlü silah, ammo -> tek havuzlu özel silah
   * Yeni silah eklemek için buraya bir giriş + draw.js içinde drawGun dalı yeterli.
   */
  MS.WEAPONS = {
    pistol:     { id: 'pistol',     name: 'P-9 TABANCA',          short: 'P-9', slot: 1, kind: 'bullet', dmg: 16, rate: 4.5, speed: 980,  spread: 0.03, pellets: 1, range: 640,  mag: 12, reload: 0.85, infinite: true, kick: 2.5, shake: 0.05, snd: 'pistol',  color: '#ffd27a', len: 21 },
    rifle:      { id: 'rifle',      name: 'AR-7 TAARRUZ TÜFEĞİ',  short: 'AR-7', slot: 2, kind: 'bullet', dmg: 17, rate: 9,   speed: 1150, spread: 0.045, pellets: 1, range: 820, mag: 30, reload: 1.4, startReserve: 240, maxReserve: 450, kick: 3.5, shake: 0.07, snd: 'rifle', color: '#ffe08a', len: 34 },
    machinegun: { id: 'machinegun', name: 'M-60 MAKİNELİ TÜFEK',  short: 'M60', slot: 3, kind: 'bullet', dmg: 15, rate: 16,  speed: 1200, spread: 0.1,  pellets: 1, range: 850,  ammo: 360, kick: 4,   shake: 0.09, snd: 'mg',      color: '#ffb347', len: 42 },
    shotgun:    { id: 'shotgun',    name: 'S-12 POMPALI TÜFEK',   short: 'S-12', slot: 4, kind: 'bullet', dmg: 13, rate: 1.6, speed: 1000, spread: 0.3,  pellets: 9, range: 430,  ammo: 50,  pierce: 1, knock: 260, kick: 9, shake: 0.25, snd: 'shotgun', color: '#ffcf6b', len: 34 },
    rocket:     { id: 'rocket',     name: 'RPG-X ROKETATAR',      short: 'RPG', slot: 5, kind: 'rocket', dmg: 70, splash: 125, rate: 1.2, speed: 640, spread: 0.015, pellets: 1, range: 1100, ammo: 16, kick: 10, shake: 0.22, snd: 'rocket', color: '#ff7b2e', len: 42 },
    laser:      { id: 'laser',      name: 'LZ-9 LAZER',           short: 'LZR', slot: 6, kind: 'beam',   dmg: 9,  rate: 20,  range: 720,  ammo: 220, kick: 0.5, shake: 0.02, snd: 'laser',   color: '#4df3ff', len: 36 },
    flamer:     { id: 'flamer',     name: 'AT-2 ALEV SİLAHI',     short: 'ALEV', slot: 7, kind: 'flame',  dmg: 6,  rate: 30,  speed: 520, spread: 0.2,  pellets: 1, range: 300,  ammo: 420, kick: 0.6, shake: 0.02, snd: 'flame',   color: '#ff8a1f', len: 36 },
  };
  MS.SPECIAL_WEAPONS = ['machinegun', 'shotgun', 'rocket', 'laser', 'flamer'];

  MS.ENEMIES = {
    walker:   { name: 'Gulyabani',  hp: 42,  speed: 82,  r: 16, dmg: 10, atkRate: 0.9, score: 10, mass: 1,
                pal: { body: '#5d6b4a', skin: '#8fa274', dark: '#2f3826', cloth: '#4a3b2e', eye: '#ff3b2f', blood: '#7a1010' } },
    runner:   { name: 'Sürüngen',   hp: 20,  speed: 200, r: 12, dmg: 7,  atkRate: 0.6, score: 15, mass: 0.7,
                pal: { body: '#9c3b26', skin: '#c4583a', dark: '#4d1a10', spike: '#e8d3b0', eye: '#ffd23b', blood: '#7a1313' } },
    brute:    { name: 'Zırhlı Dev', hp: 230, speed: 52,  r: 27, dmg: 22, atkRate: 1.3, score: 45, mass: 4, armor: 0.55, dropChance: 0.12,
                pal: { body: '#5b4a44', skin: '#7d655b', armor: '#58677a', armorLight: '#9aabc0', dark: '#262b33', eye: '#ff9a1f', blood: '#5a1010' } },
    flyer:    { name: 'Kanatlı',    hp: 28,  speed: 150, r: 14, dmg: 8,  atkRate: 1.0, score: 20, mass: 0.8, flying: true,
                pal: { body: '#4b2a5e', stripe: '#d9b84a', wing: 'rgba(190,150,230,0.5)', dark: '#22122b', eye: '#ff2d55', blood: '#3c6e1e' } },
    bomber:   { name: 'Patlayan',   hp: 32,  speed: 105, r: 18, dmg: 0,  score: 25, mass: 1.2, explode: { r: 110, dmg: 30 }, dropChance: 0.07,
                pal: { body: '#8a8a3a', skin: '#b0aa52', dark: '#45441b', glow: '#ff8c1a', eye: '#fff2a8', blood: '#8a7a10' } },
    spitter:  { name: 'Tükürücü',   hp: 38,  speed: 88,  r: 16, dmg: 8,  atkRate: 1.0, score: 25, mass: 1, ranged: { range: 420, cd: 2.4, speed: 340, dmg: 11 },
                pal: { body: '#5e8f2a', skin: '#9ccc3d', dark: '#2c4512', sac: '#c6ff4d', eye: '#ff5a1f', blood: '#4f8a12' } },
    splitter: { name: 'Bölünen',    hp: 95,  speed: 72,  r: 21, dmg: 12, atkRate: 1.0, score: 30, mass: 2, split: 'mini', dropChance: 0.08,
                pal: { body: 'rgba(40,170,160,0.8)', skin: '#59e0d0', dark: '#0f4f4a', nucleus: '#0b2f2c', eye: '#e8fffb', blood: '#1aa89a' } },
    mini:     { name: 'Yavru',      hp: 16,  speed: 165, r: 9,  dmg: 5,  atkRate: 0.7, score: 5, mass: 0.5,
                pal: { body: 'rgba(60,200,180,0.85)', skin: '#8af0e2', dark: '#0f4f4a', nucleus: '#0b2f2c', eye: '#e8fffb', blood: '#1aa89a' } },
    leaper:   { name: 'Avcı',       hp: 65,  speed: 118, r: 15, dmg: 16, atkRate: 1.0, score: 40, mass: 1, leap: true, dropChance: 0.06,
                pal: { body: '#3a2448', skin: '#5d3a73', dark: '#1a0f22', blade: '#e6dccb', eye: '#7dff4a', blood: '#4a1f5f' } },
  };

  MS.enemyWeights = function (L) {
    return [
      { item: 'walker', w: 10 },
      { item: 'runner', w: 2.5 + L * 0.8 },
      { item: 'brute', w: L >= 2 ? 0.8 + L * 0.45 : 0 },
      { item: 'flyer', w: L >= 2 ? 1.5 + L * 0.6 : 0 },
      { item: 'bomber', w: L >= 3 ? 1.2 + L * 0.4 : 0 },
      { item: 'spitter', w: L >= 3 ? 1.2 + L * 0.45 : 0 },
      { item: 'splitter', w: L >= 4 ? 1 + L * 0.35 : 0 },
      { item: 'leaper', w: L >= 5 ? 1 + L * 0.4 : 0 },
    ].filter(o => o.w > 0);
  };

  MS.UNLOCK_TEXT = {
    1: 'Canavarlar geliyor — hayatta kal!',
    2: 'Yeni tehdit: Zırhlı Devler ve Kanatlılar',
    3: 'Yeni tehdit: Patlayanlar ve Tükürücüler',
    4: 'Yeni tehdit: Bölünen Mutantlar',
    5: 'Yeni tehdit: Sıçrayan Avcılar',
  };

  /* Seviyeye ve seviye içi ilerlemeye göre zorluk */
  MS.levelParams = function (L, progress) {
    const p = progress || 0;
    return {
      hpMul: 1 + 0.16 * (L - 1),
      spdMul: Math.min(1.45, 1 + 0.04 * (L - 1)),
      dmgMul: 1 + 0.09 * (L - 1),
      interval: Math.max(0.14, 1.15 * Math.pow(0.84, L - 1)) * (1 - 0.35 * p),
      group: 1 + Math.floor((L - 1) / 2),
      maxAlive: Math.min(180, 16 + 11 * (L - 1)),
    };
  };

  MS.DROPS = {
    ammo:      { name: 'MERMİ PAKETİ',    color: '#f5c542', w: 30 },
    health:    { name: 'SAĞLIK PAKETİ',   color: '#3ddc84', w: 22, heal: 35 },
    damage:    { name: 'HASAR ARTIŞI',    color: '#ff4040', w: 9, dur: 12, icon: '✖' },
    speed:     { name: 'HIZ ARTIŞI',      color: '#35c4ff', w: 9, dur: 12, icon: '»' },
    rapid:     { name: 'HIZLI ATEŞ',      color: '#ff9a2e', w: 9, dur: 12, icon: 'ϟ' },
    explosive: { name: 'PATLAYICI MERMİ', color: '#d65cff', w: 7, dur: 11, icon: '✸' },
    shield:    { name: 'KALKAN',          color: '#6aa8ff', w: 7, dur: 9, icon: '◈' },
    weapon:    { name: 'SİLAH SANDIĞI',   color: '#a6e22e', w: 3 },
  };
  MS.POWERUPS = ['damage', 'speed', 'rapid', 'explosive', 'shield'];
})(window.MS);
