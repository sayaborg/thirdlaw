// 試作：ステージ1 の副番号 4 の砲台 9 つと、場面 7 の砲 (3144,184) を壊す前と後の、その所の当たり（検証 407 章）。使い方：node romtools/scratch/verify/vgunmap_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), PX = 0.14;
// 地形の一覧（s.cur。地図の px）で、その所に重なる四角。種類 0 は固い所、1・2 は上からだけ乗れる足場
const at = (s, L) => { return s.cur.filter(b => L.some(c => b[0] < c[0] + 16 && b[2] > c[0] && b[1] < c[1] + 16 && b[3] > c[1])).map(b => b.slice(0, 5).join(',')).join(' / ') || 'なし'; };
for (const [id, P] of [['v:0', [[2568, 432], [3064, 544], [3192, 384], [3608, 544], [3816, 432], [4312, 560], [4600, 448], [5016, 384], [5176, 448]].map(q => [q[0], q[1], [[-24, 0], [-8, 0], [8, 0]].map(d => [q[0] + d[0], q[1] + d[1]])])], ['v:7', [[3144, 184, [[3136, 176], [3152, 176], [3136, 192], [3152, 192]]]]]])
  for (const [x, y, L] of P) { const w = play(id, { enter: false }), s = w.st, m = w.m; w.ghost = 1; if (!s.X) { console.log(id, Object.keys(s).join()); break; }
    let e = null; for (let f = 0; f < 240 && !e; f++) { m.hp = m.hpMax; put(w, s.X(x - 60), s.Y(y - 60)); m.vx = m.vy = 0; frame(w, {}); e = w.enemies.find(q => Math.abs(s.mx(q.x) - x) < 24 && Math.abs(s.my(q.y) - y) < 30); }
    const a = at(s, L); if (e) A.harmEn(w, e, 1e9); for (let f = 0; f < 120; f++) { m.hp = m.hpMax; frame(w, {}); } console.log(id, x, y, '物', e ? e.type : '見つからない', '前', a, '後', at(s, L)); }
