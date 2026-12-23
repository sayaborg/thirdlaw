// ヴァルケン場面 12 の、機体を吊って飛ぶ敵（種類 6A）：落とす所は吊っている絵の所、落としたあとは荷の無い絵（$82:D73D。試作 496）。node tests/carry6a.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'), PX = S.gameUnits('v').px;
const w = play('v:12', { enter: false }), s = w.st; w.ghost = 1; let e = null, r = null; const o = s.d.objs.find(q => q[0] === 0x6A);
for (let f = 0; f < 1500 && !r; f++) { const x = Math.min(o[1] - 160, s.mx(w.m.x) + 3); put(w, s.X(x), s.Y(150)); w.m.vx = w.m.vy = 0; w.m.hp = w.m.hpMax; const b = e && [e.x, e.y]; frame(w, {}); e = e || w.enemies.find(q => q.type === 'v12fly');
  if (e && e.drop) { const d = w.enemies.find(q => q.k7 === 0x68 && q.once); r = [(d.x - e.x) / PX, (e.y - ((d.w ? d.w.m.y : d.y) + 0)) / PX, e.vart, b]; } }
const ok = r && Math.abs(r[0] - 16) < 3 && r[2] === 'v12flyE'; console.log((ok ? 'ok  ' : 'NG  ') + '吊る敵：落とした機体は、物の後ろへ ' + (r && r[0].toFixed(1)) + ' px（原作 16）、足もとは下へ ' + (r && r[1].toFixed(1)) + ' px（原作 15＋24）、絵 ' + (r && r[2])); process.exitCode = ok ? 0 : 1;
