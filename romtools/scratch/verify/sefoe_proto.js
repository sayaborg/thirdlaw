// 試作：自機は撃たずに歩くだけの 1500 f に、敵の弾が何発出て、何番の音が何回鳴ったかを数える（検証 417 章）
//  使い方：node romtools/scratch/verify/sefoe_proto.js 面…    （体に当たった出来事 'body' も数える）
const { play, GM } = require('../../../tests/world.js');
for (const st of process.argv.slice(2)) { const w = play(st), c = {}, seen = new Set(); let shots = 0;
  for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; for (let k = 0; k < Math.round(1 / 60 / GM.DT); k++) { GM.tick(w, { mx: f % 200 < 120 ? 1 : -1 });   /* 出来事 m.ev は 1 刻みごとに空になるので、刻みごとに数える */
    for (const q of w.m.ev || []) { const n = q === 'body' ? 'body' : Array.isArray(q) && q[0] === 'se' ? q[1] : null; if (n) c[n] = (c[n] || 0) + 1; } }
    for (const s of w.shots) if (!seen.has(s)) { seen.add(s); if (!s.own) shots++; } }
  console.log('試作', st, '敵の弾', shots, '鳴った音', JSON.stringify(c)); }
