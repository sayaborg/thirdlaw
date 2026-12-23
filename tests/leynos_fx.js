// レイノスの、出て消える絵（試作 536）：銃口の光は武器ごとに決まった絵、水に入った弾は水しぶきを上げて消える、地形に当たった弾は「地形」の印を付けて知らせる。機体が水に入ると大きい水しぶき
const S = require('../src/sim.js'), { play, put, GM } = require('./world.js'); let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
if (!require('../src/data.js').LEYNOS) process.exit(0);
const go = (w, inp = {}) => { let p = []; for (let k = 0; k < 4; k++) { GM.tick(w, inp); p = p.concat(w.m.ev.filter(e => e[0] === 'pic').map(e => e[3])); } return p; };   // 画面の 1 フレーム進めて、その間に出た絵の名前
{ const w = play('l:1', { enter: false }), a = w.m.wv, L = S.LWPN, got = []; w.ghost = 1;
  for (let id = 1; id <= 14; id++) { a.slots = [id]; a.cur = a.use = 0; a.n[id] = L.n[id]; a.cd = 0; let q = [], n = 0; for (let i = 0; i < 12 && !n; i++) { w.enemies.length = w.shots.length = 0; q = go(w, { fire: true }); n = w.shots.length; } got.push(n ? q[0] || '-' : '撃たない'); w.shots.length = 0; }
  say(got.every((g, i) => g === (L.lit[i + 1] || '-')), '銃口の光：' + got.join(' ')); }
for (const [st, x] of [['l:4b', 1300], ['l:5', 1540]]) { const w = play(st, { enter: false }), s = w.st; w.ghost = 1; put(w, s.X(x), w.sea.y + 6); go(w); const drop = o => { w.enemies.length = w.shots.length = 0; S.foeShot(w, s.X(x - 60), w.sea.y + 0.2, 0, -2, 1, o); return [...go(w), ...go(w), ...go(w)].filter(n => /splash/.test(n)).join(); };
  const a = drop({ se: null }), b = drop({ se: null, bl: 'ly1' }); say(a === 'lsplash' && b === 'lsplashb' && !w.shots.some(q => q.y < w.sea.y), st + '：水に入った弾 ' + a + '、爆発する弾 ' + b);
  let big = 0; for (let i = 0; i < 400 && !big; i++) { big = go(w).includes('lsplashb') && w.m.wet; w.m.hp = w.m.hpMax; } say(!!big, st + '：自機が水に入ると大きい水しぶき'); }
{ const w = play('l:3', { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < 30; i++) go(w); const n0 = w.loose.filter(q => q.pic === 'lember').length; s.f = 18200; let most = 0, bad = 0;   // 3 面目：大気の線（17520 f から上がる）が自機より上まで来た時
  for (let i = 0; i < 60; i++) { put(w, s.X(600), s.Y(900)); go(w); w.m.hp = w.m.hpMax; const q = w.loose.filter(o => o.pic === 'lember'); most = Math.max(most, q.length); bad += q.some(o => !Number.isFinite(o.x + o.y)); }
  say(!n0 && most >= 4 && !bad, '3 面目の大気の線より下で火の粉：前 ' + n0 + '、あと 同時に ' + most + ' 個'); }
process.exit(ok ? 0 : 1);
