// 試作：体のある物が、地形に触れている f を種類ごとに数える（検証 386 章）。触れる＝体の箱（P.box）を 2 px 広げた 4 辺の 12 点のどれかが地形の中。原作が地形を見ない種類で、体の当たりが効いているかを見るため。
//  絵で種類を分ける（同じ type でも機体が違うため）。自機は 4 通り（右・左・止まる・往復）、無敵。使い方：node … 面,面 [f 数 5400]
const { play, frame } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), [ids, N = 5400] = process.argv.slice(2), R = {}, PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1];
for (const id of ids.split(',')) for (let r = 0; r < 4; r++) { const w = play(id, { enter: false }), PX = S.gameUnits(id.split(':')[0]).px, seen = new Map(); w.ghost = 1;
  for (let f = 0; f < +N; f++) { w.m.hp = 1e9; frame(w, { mx: PAD[r](f), jump: f % 180 < 40, jumpPressed: f % 180 === 0 });
    for (const e of w.enemies) { if (!e.w || !isFinite(e.x) || e.hp <= 0) continue; const k = id + ' ' + e.type + '/' + (e.art || '') + '/' + (e.dk || ''), a = R[k] = R[k] || { n: 0, f: 0, t: 0, long: 0 }, m = e.w.m, b = m.P.box, g = 2 * PX; if (!seen.has(e)) { seen.set(e, 0); a.n++; }
      let hit = 0; for (const u of [0, .5, 1]) for (const [x, y] of [[b[0] - g, b[1] + u * (b[3] - b[1])], [b[2] + g, b[1] + u * (b[3] - b[1])], [b[0] + u * (b[2] - b[0]), b[1] - g], [b[0] + u * (b[2] - b[0]), b[3] + g]]) hit |= !!S.solidAt(m.x + x, m.y + y);
      a.f++; if (hit) { a.t++; const c = seen.get(e) + 1; seen.set(e, c); a.long = Math.max(a.long, c); } else seen.set(e, 0); }
    if (w.st && (w.st.clear || w.st.lost)) break; } }
for (const k of Object.keys(R)) { const a = R[k]; console.log(k, '数', a.n, '体の f', a.f, '触れた f', a.t, (100 * a.t / a.f).toFixed(1) + '%', '続き', a.long); }
