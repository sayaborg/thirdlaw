// 試作：vpausemap.py の出力の 1 行ごとに、同じ場面・同じ画面の左上で小さい地図を作り、点の違いを数える（検証 635 章）。使い方：node romtools/scratch/verify/vpausemap_proto.js 出力
const { play } = require('../../../tests/world.js'), FL = require('../../../src/field.js'), GM = require('../../../src/game.js');
for (const l of require('fs').readFileSync(process.argv[2], 'utf8').trim().split('\n')) { const q = JSON.parse(l), w = play('v:' + q.scene, { enter: false }), s = w.st;
  if (!GM.chartOf(w)) { console.log(q.st, '試作は出さない。実機の印 $1A3E', q.on.toString(16), '点', q.white.length); continue; }
  [s.camL, s.camT] = q.cam; const c = FL.chart(s, q.goal), L = 85 - c.n[0], ok = p => p[0] >= L && p[0] < 85 && p[1] >= 5 && p[1] < 53;
  const R = new Set(q.white.filter(ok).map(p => (p[0] - L) + ',' + (p[1] - 5))), P = new Set(c.dots.map(String)), G = q.grey.map(p => [p[0] - L, p[1] - 5]);
  const only = (a, b) => [...a].filter(v => !b.has(v)), hid = new Set(G.map(String)), a = only(R, P), b = only(P, R).filter(v => !hid.has(v)), x0 = Math.min(...G.map(g => g[0])), y0 = Math.min(...G.map(g => g[1]));
  console.log(q.st, '広さ', c.n.join('×'), '実の点', R.size, '試作', P.size, '実だけ', a.length, a.slice(0, 6).join(' '), '試作だけ', b.length, b.slice(0, 6).join(' '), '｜目標 実', q.goal.join(','), '試作の表', JSON.stringify((GM.chartOf(w) || {}).mark), '灰の左上', x0, y0, '試作の四角', c.view.join(',')); }
