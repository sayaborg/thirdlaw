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
console.log(bad ? '失敗 ' + bad : 'ok（向き 360 通り、拍子 10 門）');
process.exit(bad ? 1 : 0);
