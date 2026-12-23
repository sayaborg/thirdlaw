// 試作：VULCAN を 600 f 撃ち続け、生まれた弾の数・間と、飛んでいる弾の数の最大を数える（検証 427 章）。使い方：node romtools/scratch/verify/vvulslots_proto.js 面 …
const { play, GM } = require('../../../tests/world.js');
for (const st of process.argv.slice(2)) for (const L of [1, 2, 3]) { const w = play(st), a = w.m.wv, seen = new Set(), born = []; let most = 0; a.lv = [L, 1, 1, 1, 1]; a.cur = a.use = 0;
  for (let f = 0; f < 600; f++) { w.m.hp = w.m.hpMax; for (let j = 0; j < Math.round(1 / 60 / GM.DT); j++) { GM.tick(w, { fire: true, ax: w.m.x + 10, ay: w.m.y }); let n = 0; for (const q of w.shots) if (q.own) { n++; if (!seen.has(q)) { seen.add(q); born.push(f); } } most = Math.max(most, n); } }
  const g = {}; born.slice(1).forEach((b, i) => { const d = b - born[i]; g[d] = (g[d] || 0) + 1; });
  console.log('試作', st, 'VULCAN L' + L, '弾', born.length, '間', JSON.stringify(g), '飛んでいる弾の最大', most, '始め', born.slice(0, 24).join(' ')); }
