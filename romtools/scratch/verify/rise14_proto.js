// 試作 場面 14：相手を倒したあとの自動で上がる動きが、倒した時の自機の横の位置によって途中で止まらないか（検証 384 章）。相手の耐久を 0 にして、自機は横 x の床に置く。上がる間の入力は面が決めるので、与える入力は使われない。
// 使い方：node romtools/scratch/verify/rise14_proto.js [刻み px 16] [f 数 3000]
const { play, frame, put } = require('../../../tests/world.js'); const D = +process.argv[2] || 16, N = +process.argv[3] || 3000; let bad = 0, n = 0;
for (let x = 40; x <= 472; x += D) { const w = play('v:14'), s = w.st, m = w.m; put(w, s.X(x), s.Y(900)); for (let i = 0; i < 60; i++) { m.hp = m.hpMax; frame(w, {}); } const x0 = s.mx(m.x) | 0; s.ace.hp = 0; let f = 0, at = [], b = 0;
  for (; f < N && s.broke !== undefined | 1 && !(s.broke === 5 && s.my(m.y) < 100); f++) { m.hp = m.hpMax; frame(w, {}); if ((s.broke || 0) !== b) { b = s.broke; at.push(Math.round(s.mx(m.x))); } }
  const ok = f < N; n++; bad += !ok; console.log('倒した時の横', x0, ok ? '上まで f ' + f : '止まった　最後 横 ' + (s.mx(m.x) | 0) + ' 縦 ' + (s.my(m.y) | 0), '｜穴の真ん中', at.join(' ')); }
console.log('試した', n, '止まった', bad);
