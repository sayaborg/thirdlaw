// 試作の乱数 rnd（sim.js）が、何回引くと同じ並びに戻るかを、面が使う始めの種ごとに調べる（検証 600 章）。並び：始めの種・くり返しに入るまでの数・くり返しの長さ・長さの中で「レイノスのくじ（出やすさ 288・588・780）が当たる割合 ÷ 正しい割合」
// 使い方：node rndcycle_proto.js
const A = require('../../../src/sim.js');
for (const s0 of [20261130, 12345, 777, 1, 7919, 15838, 4242, 99]) { const s = { seed: s0 }, at = new Map(); let i = 0; while (!at.has(s.seed) && i < 4e6) { at.set(s.seed, i++); A.rnd(s); }
  if (i >= 4e6) { console.log(s0, '400 万回では戻らない'); continue; } const mu = at.get(s.seed), L = i - mu, r = [288, 588, 780].map(t => { let n = 0; for (let k = 0; k < L; k++) n += A.rnd(s) * 65536 < t; return (n / L * 65536 / t).toFixed(2); });
  console.log('種', s0, '入るまで', mu, 'くり返し', L, '（毎 f 1 回引くと', (L / 60).toFixed(0), '秒）', '当たりの割合の比', r.join(' ')); }
const p = [...Array(4e5)].map((_, k) => { const s = { seed: k * 5369 + 1 }; for (let i = 0; i < 10; i++) A.rnd(s); return s.seed; }); console.log('違う種 40 万個を 10 回進めて残る違う値', new Set(p).size);
