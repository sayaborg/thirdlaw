// 試作：ヴァルケンの面で、敵・仕掛けの弾が出た数と、銃口の光（vmuz）・薬莢（vcase）が出た数を弾の絵ごとに数える（検証 555。実機は vfoelit.py）。使い方：node vfoelit_proto.js [f 数]
const { play, GM } = require('../../../tests/world.js'); const N = +(process.argv[2] || 3000), PER = Math.round(1 / 60 / GM.DT);
for (const id of ['v:0', 'v:1', 'v:2', 'v:3', 'v:7', 'v:8', 'v:9', 'v:10', 'v:11', 'v:12', 'v:13', 'v:14', 'v:16', 'v:17']) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, '始められない'); continue; }
  const m = w.m, seen = new Set(w.shots), c = {}, P = {}; w.ghost = 1;
  for (let f = 0; f < N; f++) { m.hp = m.hpMax; const q = f % 480; for (let i = 0; i < PER; i++) { GM.tick(w, { mx: q < 300 ? 1 : q < 420 ? -1 : 0, jump: f % 90 < 25, aimX: m.x + 50, aimY: m.y });
    for (const b of w.shots) if (!seen.has(b)) { seen.add(b); if (!b.own) { const k = (b.art || b.pic || '弾') + (b.lit ? '+' : ''); c[k] = (c[k] || 0) + 1; } }
    for (const e of [...m.ev]) if (e[0] === 'pic') P[e[3]] = (P[e[3]] || 0) + 1; } }
  console.log(id, '敵の弾', JSON.stringify(c), '絵の出来事', JSON.stringify(P)); }
