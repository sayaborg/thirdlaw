// 試作：レイノス2 の誘導弾で、押すたびに出る弾の数と弾倉の減りを数える（検証 421 章）。使い方：node romtools/scratch/verify/l2volley_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const nm of ['MSL.45-A', 'MSL.47-A', 'MSL.55-XP', 'MSL.100-S', 'RL-V4']) { const w = play('l2:1'); w.m.wv = A.l2Arms([nm]); const a = w.m.wv, s = a.ws[nm], m0 = s.mag, seen = new Set(); let n = 0, vol = 0; a.cur = 0;
  for (let f = 0; f < 130; f++) { w.m.hp = w.m.hpMax; for (let j = 0; j < Math.round(1 / 60 / GM.DT); j++) { const p = s.mag; GM.tick(w, { fire: f % 4 < 2, ax: w.m.x + 10, ay: w.m.y }); if (s.mag < p) vol++; for (const q of w.shots) if (q.own && !seen.has(q)) { seen.add(q); n++; } } }
  console.log('試作', nm, '撃った回数', vol, '出た弾', n, '弾倉', m0, '→', s.mag); }
