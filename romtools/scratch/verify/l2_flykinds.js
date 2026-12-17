// 検証 145：試作の任務ごとの空の敵の種類（配置の行の 3 つ目が g・a 以外）と、試作の表 L2H に行があるかを並べる。node romtools/scratch/verify/l2_flykinds.js
const S = require('../../../src/sim.js'), VS = require('../../../src/vscene.js');
const { play } = require('../../../tests/world.js');
const src = require('fs').readFileSync(__dirname + '/../../../src/l2scene.js', 'utf8');
const L2Hkeys = new Set([...src.matchAll(/'(6[0-9A-F]{6})'\s*\(s, w, e\)/g)].map(m => m[1]));
for (let n = 21; n <= 27; n++) { const w = play(VS.id(n)), s = w.st; const c = {};
  for (const o of s.d.l2.sp) if (o[2] !== 'g' && o[2] !== 'a') { const h = o[7]; c[h] = c[h] || [o[2], 0, L2Hkeys.has(h)]; c[h][1]++; }
  console.log(n, JSON.stringify(c)); }
