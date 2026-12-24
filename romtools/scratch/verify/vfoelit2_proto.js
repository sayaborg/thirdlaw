// 試作：敵・仕掛けの弾が生まれた f に、24 px 以内で銃口の光（vmuz）が出たかを、弾の絵と撃った物の種類ごとに数える。光だけ出て弾の無い f も数える（検証 560。実機は vfoelit.py）。使い方：node vfoelit2_proto.js [f 数]
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'); const N = +(process.argv[2] || 1500), PER = Math.round(1 / 60 / GM.DT);
for (const id of ['v:0', 'v:1', 'v:2', 'v:3', 'v:7', 'v:8', 'v:9', 'v:10', 'v:11', 'v:12', 'v:13', 'v:14', 'v:16', 'v:17']) { const w = play(id, { enter: false }), m = w.m, seen = new Set(w.shots), c = {}; w.ghost = 1; let alone = 0;
  for (let f = 0; f < N; f++) { m.hp = m.hpMax; const q = f % 480, S = [], L = []; for (let i = 0; i < PER; i++) { GM.tick(w, { mx: q < 300 ? 1 : q < 420 ? -1 : 0, jump: f % 90 < 25, aimX: m.x + 50, aimY: m.y });
      for (const b of w.shots) if (!seen.has(b)) { seen.add(b); if (!b.own) S.push(b); } for (const e of m.ev) if (e[0] === 'pic' && e[3] === 'vmuz') L.push(e); }
    const px = 0.14; for (const b of S) { const near = L.some(e => Math.hypot(e[1] - b.x, e[2] - b.y) < 24 * px + Math.hypot(b.vx, b.vy) / 60), by = w.enemies.filter(e => Math.hypot(e.x - b.x, e.y - b.y) < 9).sort((p, r) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(r.x - b.x, r.y - b.y))[0], k = (b.art || '弾') + '／' + (by ? by.kind || by.mv || by.pset : '?'); const o = c[k] = c[k] || [0, 0]; o[0]++; o[1] += near; }
    if (L.length && !S.length) alone += L.length; }
  console.log(id, Object.entries(c).map(([k, o]) => k + ' ' + o[1] + '/' + o[0]).join('、'), '弾の無い光', alone); }
