// レイノスの砲の表の読み方（src/leynos1.js の kit.dir8・kit.gun）を確かめる。
//   node tests/leynos_guns.js
// 向きの境は、原作 $D8DE を ROM の値で総当たりした結果（解析 17）：画面の角度（右 0 度、下 90 度）で 27・64・117・154・207・244・297・334 度
const K = require('../src/leynos1.js').kit;
const want = a => (a >= 334 || a < 27) ? 2 : a < 64 ? 1 : a < 117 ? 0 : a < 154 ? 7 : a < 207 ? 6 : a < 244 ? 5 : a < 297 ? 4 : 3;
let bad = 0;
for (let a = 0; a < 360; a++) { const r = a * Math.PI / 180, d = K.dir8(Math.round(1000 * Math.cos(r)), Math.round(1000 * Math.sin(r))); if (d !== want(a)) { bad++; console.log('ちがう', a, d, want(a)); } }
// 拍子：256 フレームのうち撃つ回数と並び
const beat = g => { const o = []; for (let f = 0; f < 256; f++) { const w = { game: 'l', shots: [], m: { ev: [] } }; if (K.gun(w, { f }, 0, 0, g, 10, 0, 0, 1) >= 0) o.push(f); } return o; };
const exp = { ship1a: 8, ship1b: 8, land2: 8, ship3: 8, escort: 8, g3a: 8, g3b: 8, g3c: 8, g6a: 4, top: 8 };
for (const k in exp) { const b = beat(K.GT[k]); if (b.length !== exp[k]) { bad++; console.log('拍子がちがう', k, b.length); } console.log(k, '256 フレームに ' + b.length + ' 回：' + b.slice(0, 5).join(',') + '…'); }
// 速さ：右へ撃った弾の速さ（px／フレーム）
const w = { game: 'l', shots: [], m: { ev: [] } }; K.gun(w, { f: 0 }, 0, 0, K.GT.top, 10, 0, 0, 1); const q = w.shots[0]; console.log('速さ', (Math.hypot(q.vx, q.vy) / K.VPF).toFixed(3), 'px／フレーム');
// 3 面目の番人の 3 門目は、下向き（0・1・7）には撃たない
for (const [dx, dy, ok] of [[0, 10, 0], [10, 10, 0], [-10, 10, 0], [10, 0, 1], [0, -10, 1], [-10, 0, 1]]) { const w2 = { game: 'l', shots: [], m: { ev: [] } }, g = K.GT.g3c.slice(); g[0] = 0; g[1] = 0; K.gun(w2, { f: 0 }, 0, 0, g, dx, -dy, 0, 1); if (w2.shots.length !== ok) { bad++; console.log('3 門目の向きがちがう', dx, dy); } }
// 建物の砲台（検証 440.1・440.2。試作 477）：置いた台ごとに、まわり 1 度おきの相手へ撃てる向き（0 下・4 右・8 上・12 左。8 方位の台は 2 倍して書く）と速さ。撃てる側は置く処理だけで決まる
{ const { play } = require('./world.js'), S = require('../src/sim.js'), LS = require('../src/leynos.js'), D = require('../src/data.js').LEYNOS, seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), PX = K.PX || S.LY_PX;
  const want = { CB1A: [seq(4, 12), 4], CB44: [[0, ...seq(8, 15)], 2.5], CB56: [seq(1, 7), 2.5], CB9E: [[4, 6, 8, 10, 12], 2.5], CBAA: [[4, 6, 8, 10, 12], 4] }, seen = {};
  for (const n of ['4b', '4c', '6b', '6c', '8c']) { const w = play('l:' + n, { enter: false }), s = w.st;
    for (const o of D[n].placed || []) if (want[o[2]]) { const x = s.X(o[0]), y = s.Y(o[1]), e = w.enemies.find(e => e.tur && Math.abs(e.x - x) < 1e-6 && Math.abs(e.y - y) < 1e-6); if (!e) continue;
      const g = e.tur.g, on = new Set(), sp = new Set(), N = g[7] || 8; for (let a = 0; a < 360; a++) { const t = { game: 'l', shots: [], m: { ev: [] } }; const d = K.gun(t, { f: 0 }, 0, 0, g, 1000 * Math.sin(a * Math.PI / 180) * PX, -1000 * Math.cos(a * Math.PI / 180) * PX, 0, 1); if (d >= 0) { on.add(d * 16 / N); sp.add(+(Math.hypot(t.shots[0].vx, t.shots[0].vy) / K.VPF).toFixed(2)); } }
      const got = [...on].sort((a, b) => a - b).join() + ' ' + [...sp].join(); seen[o[2]] = (seen[o[2]] || 0) + 1; if (got !== want[o[2]][0].join() + ' ' + want[o[2]][1]) { bad++; console.log('砲台の撃てる向きがちがう', n, o, got); } } }
  console.log('建物の砲台：' + Object.entries(seen).map(a => a[0] + ' ' + a[1] + ' 台').join('、')); if (Object.keys(seen).length !== 5) bad++;
  // 機体の銃（検証 440.3）：物の中心から前・上へ何 px の所から、横・縦いくつの速さで出るか（左を向いた機体。縦の乱数は 0.05 px／f まで）
  const fire = (gun, ally) => { const t = { game: 'l', shots: [], m: { ev: [], x: -200 * PX, y: 0 } }, e = { x: 0, y: 0, face: ally ? 1 : -1, ally, t: 0, fire: 1 }, f = e.face; K.suitFire(t, { luck: { seed: 1 }, nd: 2 }, e, K.SUITGUN[gun], { x: f * 200 * PX, y: 0 }); return t.shots.map(q => [q.x * f / PX, q.y / PX, q.vx * f / K.VPF, Math.abs(q.vy / K.VPF) < 0.06 ? 0 : q.vy / K.VPF, q.dmg].map(v => +v.toFixed(2)).join()).join(' '); };
  for (const [g, al, v] of [['suit', 0, '12,1,2,0,2'], ['drop', 0, '6,1,2,0,2'], ['aim', 0, '12,1,2.5,0,2'], ['two', 0, '14,9,2,1,1 14,7,2,0,1 14,-7,2,0,1 14,-9,2,-1,1'], ['ally', 1, '12,0,2,0,1'], ['guard', 1, '16,6,6,0,1']]) { const r = fire(g, al); if (r !== v) { bad++; console.log('機体の銃がちがう', g, r, v); } } }
console.log(bad ? '失敗 ' + bad : 'ok（向き 360 通り、拍子 10 門）');
process.exit(bad ? 1 : 0);
