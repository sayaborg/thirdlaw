// 試作：レイノス 4a で落ちている間に出る物の、画面の中の動き（検証 498 章。ly4afoes.py と同じ形）。使い方：node ly4afoes_proto.js [f 2600]
const { play, frame } = require('../../../tests/world.js'), w = play('l:4a', {}), N = +(process.argv[2] || 2600), T = new Map(), n = {};
for (let f = 0; f < N; f++) { frame(w, {}); w.m.hp = w.m.hpMax; const s = w.st; if (s.name !== '4a' && !s.camT) break;
  for (const e of [...w.enemies, ...w.shots.filter(q => !q.own)]) { if (!T.has(e)) T.set(e, { f, P: [] }); T.get(e).P.push([s.mx(e.x) - s.camL, s.my(e.y) - s.camT]); } }
for (const [e, { f, P }] of T) { const k = e.type || '弾'; if (P.length < 12 || (n[k] = (n[k] || 0) + 1) > 4) continue; const d = (a, b, i) => ((P[b][i] - P[a][i]) / (b - a)).toFixed(2), z = P.length - 1;
  console.log(k, '出た f', f, '長さ', P.length, '始め', P[0].map(v => v.toFixed(0)).join(','), '1 f の動き（横, 縦） 始め', d(0, 5, 0), d(0, 5, 1), '中', d(z >> 1, (z >> 1) + 5, 0), d(z >> 1, (z >> 1) + 5, 1), '終わり', d(z - 5, z, 0), d(z - 5, z, 1)); }
