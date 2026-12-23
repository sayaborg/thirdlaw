// 試作：場面 14 の飛ぶ小さい物の動き（検証 468 章）。相手の耐久を 1700 にして、出てから 24 f ごとの画面の位置と速さ（px/f）を出す。使い方：node v14drone_proto.js f数
const { play, frame } = require('../../../tests/world.js'), w = play('v:14', { enter: false }), s = w.st, m = w.m, PX = 0.14, seen = new Map(); let id = 0;
for (let f = 0; f < +process.argv[2]; f++) { frame(w, {}); m.hp = m.hpMax; if (s.ace) s.ace.hp = 1700; const X = o => (s.mx(o.x) - s.camL).toFixed(0), Y = o => (s.my(o.y) - s.camT).toFixed(0);
  for (const [d, q] of seen) if (!(s.drones || []).includes(d)) { console.log('#' + q.n, '消えた 出てから', f - q.f, '位置', q.at); seen.delete(d); }
  for (const d of s.drones || []) { let q = seen.get(d); if (!q) seen.set(d, q = { n: ++id, f, x: d.x, y: d.y }); if (q.n % 5 === 1 && (f - q.f) % 24 === 0) console.log('#' + q.n, 'f', f, '出てから', f - q.f, '段', d.ph, '位置', X(d), Y(d), '速さ', ((d.x - q.x) / PX).toFixed(2), (-(d.y - q.y) / PX).toFixed(2), '自機', X(m), '相手', X(s.ace)); q.x = d.x; q.y = d.y; q.at = X(d) + ' ' + Y(d); } }
