// 試作：ヴァルケンの MISSILE・NAPALM を撃ち続け、生まれた弾を数える（検証 420 章）。使い方：node romtools/scratch/verify/vweapcount_proto.js [フレーム]
const { play, GM } = require('../../../tests/world.js'), N = +process.argv[2] || 600;
for (const k of [2, 4]) for (const L of [1, 2, 3]) { const w = play('v:10'), a = w.m.wv, seen = new Set(), born = []; a.lv = [1, 1, 1, 1, 1]; a.lv[k] = L; a.cur = a.use = k;
  for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax; for (let j = 0; j < Math.round(1 / 60 / GM.DT); j++) { GM.tick(w, { fire: true, ax: w.m.x + 10, ay: w.m.y }); for (const q of w.shots) if (q.own && !seen.has(q)) { seen.add(q); born.push(f); } } }
  console.log('試作', a.cur === k ? '' : '替わった', ['', '', 'MISSILE', '', 'NAPALM'][k] + ' L' + L, N + ' f に', born.length, '発　始め', born.slice(0, 14).join(' ')); }
