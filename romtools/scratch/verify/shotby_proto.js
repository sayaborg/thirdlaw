// 試作：道（sameplay.py の path の json）を自機に通らせ、敵の弾が出た f・出た所（画面 px）・絵の名前を並べ、絵ごとに数と居た f を足す（検証 601 章。vshotby.py と並べる）。使い方：node shotby_proto.js 面 道.json [始めに待つ f 60] [f 数 1800] [並べる数 40]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [id, J, a, b, c] = process.argv.slice(2), P = require(J).path, T0 = +a || 60, N = +b || 1800, K = c == null ? 40 : +c;
const w = play(id, { enter: false }), s = w.st, m = w.m, dy = process.env.DY != null ? +process.env.DY : s.my(m.y) - P[0][1], C = {}, seen = new Map(); let n = 0;
for (let f = 0; f < N + T0; f++) { const q = P[Math.min(P.length - 1, Math.max(0, f - T0))]; put(w, s.X(q[0]), s.Y(q[1] + dy)); m.vx = m.vy = 0; m.hp = m.hpMax; frame(w, {});
  for (const e of w.shots) if (!e.own) { const k = e.art || e.mv || e.kind || '-'; if (!seen.has(e)) { seen.set(e, k); C[k] = C[k] || [0, 0]; C[k][0]++; if (++n <= K) console.log(f - T0, k, '画面', Math.round(s.mx(e.x) - s.camL), Math.round(s.my(e.y) - s.camT), '速さ px/f', (e.vx / A.gameUnits(w.game).vpf).toFixed(2), (e.vy / A.gameUnits(w.game).vpf).toFixed(2)); } C[k][1]++; } }
console.log('試作', id, '[数, 居た f]', JSON.stringify(C), '合計', n);
