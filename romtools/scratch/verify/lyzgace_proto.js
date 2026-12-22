// 検証 354：試作の 7a の居住区（重力あり）で、くじの機体を種類ごとに 1 機ずつ出し、32 f おきの画面の位置を見る。 node lyzgace_proto.js 値の組 [f]
const { play, frame } = require('../../../tests/world.js');
const ps = process.argv[2], N = +(process.argv[3] || 6000), w = play('l:7a', { enter: false }), s = w.st, T = new Map(), PX = s.X(1) - s.X(0);
const dx = s.X(2095) - w.m.x, dy = s.Y(500) - w.m.y; w.m.x += dx; w.m.y += dy; for (const f of w.m.feet) { f.x += dx; f.y += dy; }
for (let f = 0; f < N; f++) {
  w.m.hp = 1e7; w.shots = w.shots.filter(q => !q.own); if (s.in7) s.rate = 3000; frame(w, { mx: 0, my: 0 });
  for (const e of w.enemies) if (e.pset === ps && e.hp > 0) { let t = T.get(e); if (!t) T.set(e, t = { b: f, l: [] }); t.f = f; if ((f - t.b) % 32 === 0) t.l.push((s.mx(e.x) - s.camL).toFixed(0) + '/' + (s.my(e.y) - s.camT).toFixed(0) + ':' + e.ptype); }
}
let n = 0; for (const t of T.values()) if (n++ < 4) console.log(ps, '出た', t.b, '寿命', t.f - t.b, t.l.slice(0, 32).join(' '));
console.log('自機', (s.mx(w.m.x) - s.camL).toFixed(0) + '/' + (s.my(w.m.y) - s.camT).toFixed(0), 'カメラ', s.camL.toFixed(0), s.camT.toFixed(0), 'in7', s.in7, '種類', [...new Set(w.enemies.map(e => e.type + ':' + e.pset))].join(' '));
