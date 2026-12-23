// 試作：レイノス 8c の最後の相手が出す小さい敵（lydrift の drone）の体が、地形で止まる f を数える（検証 389 章）。原作 $B9AC は地形を見ない（388.4。プ）。
//  自機は最後の相手の近くへ運んで止める。止まった f＝計画は 0.7 px/f 以上動いているのに、体の速さが 0.2 px/f より小さい f。離れ＝計画と体の間 px。使い方：node … [f 数 5400] [自機の横のずれ px,…]
const { play, frame, put } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), N = +process.argv[2] || 5400, PX = S.gameUnits('l').px;
for (const dx of (process.argv[3] || '-100,-40,40').split(',').map(Number)) { const w = play('l:8c', { enter: false }), s = w.st; w.ghost = 1; const st = new Map(); let g = [], stop = 0, wall = 0, F = 0, in0 = 0, fin = null, t0 = -1;
  for (let f = 0; f < N; f++) { fin = w.enemies.find(e => e.kind === 'final' || e.type === 'final') || fin; if (fin) { put(w, fin.x + dx * PX, fin.y); } w.m.hp = 1e9; frame(w, {}); if (s.lost) break; if (fin && t0 < 0) t0 = f;
    for (const e of w.enemies) { if (e.dk !== 'drone' || !e.plan || e.appear > 0 || !e.w) continue; const o = st.get(e); st.set(e, { x: e.x, y: e.y, px: e.plan.x, py: e.plan.y }); if (!o) continue; F++;
      const v = Math.hypot(e.x - o.x, e.y - o.y) / PX, q = Math.hypot(e.plan.x - o.px, e.plan.y - o.py) / PX; g.push(Math.hypot(e.x - e.plan.x, e.y - e.plan.y) / PX); stop += q > .7 && v < .2; in0 += !!S.solidAt(e.plan.x, e.plan.y); } }
  g.sort((a, b) => a - b); console.log('自機のずれ', dx, '相手', !!fin, '小さい敵', st.size, 'f', F, '止まった f', stop, '計画が地形の中の f', in0, '離れ 中央', (g[g.length >> 1] || 0).toFixed(1), '九割', (g[g.length * .9 | 0] || 0).toFixed(1)); }
