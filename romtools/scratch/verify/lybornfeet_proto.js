// 試作：レイノスの機体が出た時に足もと（e.y）が地形の中にいる数と、そのあと 30 f で出た上向きの最大の速さ（検証 453 章。431.3 のはね上がり）。使い方：node lybornfeet_proto.js f 面…
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'); const { px: PX, vpf: VPF } = A.gameUnits('l');
for (const id of process.argv.slice(3)) { const w = play(id, { enter: false }), s = w.st; w.ghost = 1; const old = new Set(w.enemies), T = []; let n = 0, bad = 0; const V = [], G = [];
  for (let f = 0; f < +process.argv[2]; f++) { for (let i = 0; i < 4; i++) { GM.tick(w, { mx: f % 400 > 260 ? 1 : 0 });
      for (const e of w.enemies) if (!old.has(e)) { old.add(e); if (!e.pset || !e.cy) continue; n++; const r = A.solidAt(e.x, e.y); const q = { e, f, in: r ? Math.round((A.groundAt(e.x, e.y + e.cy) - e.y) / PX) : 0, v: 0 }; if (r) bad++; T.push(q); }
      for (const q of T) if (f - q.f < 30 && q.e.w) q.v = Math.max(q.v, q.e.w.m.vy / VPF); }
    w.m.hp = w.m.hpMax; }
  for (const q of T) (q.in ? V : G).push(q.v); const mx = a => a.length ? Math.max(...a).toFixed(1) : '-', md = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1].toFixed(1) : '-';
  console.log(id, '出た機体', n, '足もとが地形の中', bad, '深さ px', T.filter(q => q.in).map(q => q.in).slice(0, 14).join(','), '｜30 f の上向き最大 px/f：中', '中央', md(V), '最大', mx(V), '／外', '中央', md(G), '最大', mx(G)); }
