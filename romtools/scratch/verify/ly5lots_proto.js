// 試作のレイノス 5 面目：合流のあと N f に出た敵を種類ごとに 数・画面に居た f・居た長さ で数える（検証 630 章。実機は ly5lots.py）。使い方：node ly5lots_proto.js 種 [N 3000]
const { play, frame, put } = require('../../../tests/world.js'), w = play('l:5', { enter: false }), s = w.st, m = w.m, N = +process.argv[3] || 3000; s.seed = s.luck.seed = (+process.argv[2] || 1) * 7919; put(w, s.wait.x, m.y);
const C = {}, S = {}, T = {}, born = new Map(); let n = 0, full = 0;
while (n < N) { m.hp = m.hpMax; m.ruin = 0; frame(w, {}); if (!s.met) continue; n++; const F = w.enemies.filter(e => e.hp > 0 && !e.gone && !e.ally); full += F.length;
  for (const e of F) { const k = e.type + ':' + (e.name || ''); if (!born.has(e)) { born.set(e, [k, n]); C[k] = (C[k] || 0) + 1; } const X = s.mx(e.x) - s.camL, Y = s.my(e.y) - s.camT; if (X >= 0 && X < 320 && Y >= 0 && Y < 224) S[k] = (S[k] || 0) + 1; }
  for (const [e, b] of born) if (!F.includes(e)) { born.delete(e); (T[b[0]] = T[b[0]] || []).push(n - b[1]); } }
console.log('種', process.argv[2], '敵の数の平均', (full / n).toFixed(1), Object.keys(C).map(k => `${k} 数${C[k]} 画面${S[k] || 0} 長さ${T[k] ? T[k].sort((a, b) => a - b)[T[k].length >> 1] : '-'}`).join(' '));
