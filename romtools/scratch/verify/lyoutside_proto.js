// 検証 354：試作のレイノスで、原作の消える範囲（$BBBC。横 −48〜367・縦 −288〜463）の外に続けて居た f の最大を、種類ごとに数える。 node lyoutside_proto.js 面 秒 mx [自機を運ぶ地図の横 縦]
const { play, frame } = require('../../../tests/world.js');
const [st, sec, mx, X, Y] = process.argv.slice(2), w = play(st, { enter: false }), s = w.st, R = {};
if (X) { const dx = s.X(+X) - w.m.x, dy = s.Y(+Y) - w.m.y; w.m.x += dx; w.m.y += dy; for (const f of w.m.feet) { f.x += dx; f.y += dy; } }
for (let f = 0; f < sec * 60; f++) {
  w.m.hp = 1e7; w.shots = w.shots.filter(q => !q.own); frame(w, { mx: +mx, my: 0, jump: +mx && f % 90 < 40 });
  for (const e of w.enemies) if (e.hp > 0 && e.x != null) { const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT, o = x < -48 || x >= 368 || y < -288 || y >= 464; e._o = o ? (e._o || 0) + 1 : 0; const k = e.type + ':' + (e.pset || ''); R[k] = R[k] || { n: new Set(), o: 0 }; R[k].n.add(e); if (e._o > R[k].o) R[k].o = e._o; }
}
console.log(st, Object.entries(R).filter(([, r]) => r.o > 60).map(([k, r]) => `${k}×${r.n.size} 外に ${r.o} f`).join(' | ') || '60 f をこえて外に居た物は無い', '今いる敵', w.enemies.filter(e => e.hp > 0).length);
