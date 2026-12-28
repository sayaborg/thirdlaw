// ヴァルケンの弾が当たった時の形（検証 521.1。試作 569）：弾の欄 bl［体, 地形, 盾］。出た爆発を「絵/音 × 個数」で並べる
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const form = (bl, where) => { const w = play('v:9', { enter: false }), m = w.m, L = {}; w.ghost = 1; for (let k = 0; k < 40; k++) frame(w, {}); w.enemies = []; w.shots = []; w.blasts = []; const c = S.frame(m), q = { se: null, ...(bl && { bl }) }, inp = where === '盾' ? { shield: true } : {};
  if (where === '盾') for (let k = 0; k < 30; k++) { frame(w, inp); w.shots = []; w.enemies = []; w.blasts = []; }
  if (where === '地形') S.foeShot(w, m.x + 8, m.feet[0].y + 1, 0, -2, 6, q); else S.foeShot(w, m.x + m.facing * 6, m.y, -m.facing * 4, 0, 6, q);
  const only = w.shots[w.shots.length - 1]; for (let f = 0; f < 60; f++) for (let k = 0; k < 4; k++) { w.enemies = []; w.shots = w.shots.filter(s => s === only); GM.tick(w, inp); for (const e of m.ev) if (e[0] === 'boom') { const n = (e[5] || '炎') + '/' + (e[6] === '' ? '無' : (e[6] || '既定').replace(/^v:/, '')); L[n] = (L[n] || 0) + 1; } }
  return Object.entries(L).map(([n, k]) => n + '×' + k).join(' ') || '無し'; };
const FOUR = '炎/69×1 炎/無×4', ONE = '炎/無×1', HIT = 'vhit/7e×1', GL = 'vglint/無×1';
for (const [name, bl, want] of [['ふつうの砲の弾 A7FF', null, [HIT, HIT, GL]], ['場面 8 の砲 A7F1', S.VBL.A7F1, [FOUR, FOUR, FOUR]], ['ねらう弾 A825', S.VBL.A825, [ONE, ONE, HIT]], ['発射機 A82B', S.VBL.A82B, [ONE, '無し', HIT]], ['護衛 A831', S.VBL.A831, [ONE, '無し', ONE]]])
  ['体', '地形', '盾'].forEach((p, i) => { const got = form(bl, p); say(got === want[i], name + '、' + p + '：' + got + '（原作 ' + want[i] + '）'); });
{ const w = play('l:1', { enter: false }), n = S.LWPN.skip; let k = 0; w.ghost = 1; frame(w, {}); for (let i = 0; i < 40; i++) { w.loose = []; w.enemies = [{ type: 'l2fly', x: w.m.x + 8, y: w.m.y, hp: 1e9, hp0: 1e9, ext: 1, hb: S.pxBoxes([10, 10], 0.19) }]; w.shots = [{ x: w.m.x + 7, y: w.m.y, vx: 20, vy: 0, life: 3, own: 1, wd: 0, big: 0, art: 'l', skip: n[1], seH: '' }]; GM.tick(w, {}); k += w.loose.filter(o => o.pic === 'l' && o.vx < 0).length; }
  say(k >= 17 && k <= 23, 'レイノスの LG-GUN の跳ねる弾の絵：40 回当てて ' + k + ' 回（2 回に 1 回、来た方へ）'); }
process.exit(bad);
