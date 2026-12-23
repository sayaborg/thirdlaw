// ヴァルケン場面 9 の 4 機目（設計の見直し 113）：地面の下から跳び上がって出て、地面の上で戦い、倒すと次の場面へ進めるか
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'); let bad = 0; const ok = (t, c) => { if (!c) bad = 1; console.log((c ? 'ok  ' : 'NG  ') + t); };
const w = play('v:9'), s = w.st, m = w.m, Y = [], X = []; let out = 0, t = 0, to = null;
for (let f = 0; f < 6000 && !to; f++) { m.hp = m.hpMax; const e = s.boss; if (e && s.kills < 3 || t > 1200) e && (e.hp = 0); frame(w, { mx: 1 }); to = GM.after(w); const q = s.boss;
  if (q && s.kills === 3) { t++; if (Y.length < 40) { Y.push(s.my(q.y)); X.push(s.mx(q.x) - s.camL); } else if (q.y < S.groundAt(q.x, q.y + 1e3)) out++; } }
const at = [1, 8, 16].map(n => Math.round(Y[n - 1])); ok(`出方：1・8・16 f 後の縦 ${at}（原作 248・205・179）、横 ${Math.round(X[8])}（原作 128）`, [248, 205, 179].every((v, i) => Math.abs(v - at[i]) <= 2) && Math.abs(X[8] - 128) <= 2);
ok(`地面の下にいる f：${out} ／ ${t}`, t > 1000 && !out); ok(`4 機を倒すと次へ：${s.kills} 機、${to && to.to}`, s.kills === 4 && !!to && to.to === 'v:10'); process.exit(bad);
