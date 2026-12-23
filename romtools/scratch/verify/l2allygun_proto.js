// 試作：味方 R25・R26・R32 の銃を −100 に向けて的を無くし、1 f に回る量と止まる向きを見る（検証 433 章。429.2 の照らし）。使い方：node romtools/scratch/verify/l2allygun_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const n of ['l2:1', 'l2:2', 'l2:4', 'l2:5', 'l2:6']) { const w = play(n, { enter: false }), s = w.st, m = w.m; w.ghost = 1; const done = {}; const x0 = m.x; let foe = null;
  for (let f = 0; f < 6000; f++) { const ux = Math.min(x0 + f * A.PXM, s.X(s.W) - 60 * A.PXM), g = A.groundAt(ux, m.y + 40 * A.PXM); if (A.getG() > 0) { m.x = ux; if (g > -1e8) m.y = g + 34 * A.PXM; m.vx = m.vy = 0; } m.hp = m.hpMax;
    const all = [...w.enemies, ...(s.allies || []), ...(s.act || [])], E = [...new Set(all)].filter(e => ['r25', 'r26', 'r32'].includes(e.h) && e.hp > 0);
    for (const e of w.enemies) if (E.length && !E.includes(e) && !e.ally && e.hp > 0) e.hp = 0;
    for (const e of E) { const q = 'gun' in e ? e : e.plan && 'gun' in e.plan ? e.plan : null; if (!q || done[e.h] && done[e.h].e !== e) continue; const d = done[e.h] ||= { e, q, L: [], t: f }; if (d.t === f) { q.gun = -100; q.tg = null; } d.L.push(q.gun); }
    for (let i = 0; i < 4; i++) GM.tick(w, {}); }
  for (const h in done) console.log(n, h, '1 f ごとの向き', done[h].L.slice(0, 8).join(' '), '… 120 f 後', done[h].L[120]); }
