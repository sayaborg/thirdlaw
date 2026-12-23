// 試作：場面 8 の砲と場面 14 の飛ぶ部品を倒した時に、アイテム（w.items）が出るか（検証 520 章）
const { play, frame } = require('../../../tests/world.js');
for (const [id, type] of [['v:8', 'v8gun'], ['v:14', 'v14bit']]) { const w = play(id, { enter: false }); w.ghost = true; let q, n = 0;
  for (let f = 0; f < 900 && !q; f++) { frame(w, {}); q = w.enemies.find(e => e.type === type && e.hp > 0); }
  if (!q) { console.log(id, type, '出ない'); continue; } for (let k = 0; k < 30; k++) frame(w, {}); const n0 = w.items.length; require('../../../src/sim.js').harmEn ? 0 : 0; q.hp = -1; require('../../../src/sim.js').felled(w, q);
  for (let k = 0; k < 120; k++) { frame(w, {}); n = Math.max(n, w.items.length - n0); } console.log(id, type, '倒したあと 120 f に増えたアイテム', n); }
