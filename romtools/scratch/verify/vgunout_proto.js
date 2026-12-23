// 試作：ヴァルケンの、体を持たない砲・乗り物・ボスの弾が、出た刻みに、いちばん近い物の中心から何 px か（検証 446 章）。
// 使い方：node vgunout_proto.js 面[@自機を置き直す間隔 f] …  自機は 600 f ごとに向きを替えて歩き、間隔を渡すと敵のそばへ順に置き直す
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
for (const arg of process.argv.slice(2)) { const [id, hop] = arg.split('@'), w = play(id, { enter: false }), m = w.m, T = {}; w.ghost = 1; const seen = new WeakSet(w.shots); let n = 0;
  for (let f = 0; f < 9000 && !w.over; f++) { m.hp = m.hpMax;
    if (hop && f % +hop === 0) { const t = w.enemies.filter(e => e.hp > 0 && !e.hide), e = t[n++ % (t.length || 1)]; if (e) { m.x = e.x + (n % 2 ? -90 : 90) * P; m.y = e.y + (n % 3 - 1) * 60 * P; m.vx = m.vy = 0; m.feet.forEach(q => { q.x = m.x; q.y = m.y - m.P.hStand; }); } }
    for (let i = 0; i < 4; i++) { const pos = new Map(w.enemies.map(e => [e, [e.x, e.y]])); GM.tick(w, { mx: f % 600 < 300 ? 1 : -1, jump: f % 90 < 25 });
      for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (q.own) continue; let b, d0 = 90 * P; for (const [e, [x, y]] of pos) { const d = Math.hypot(q.x - x, q.y - y); if (d < d0) { d0 = d; b = [e, x, y]; } } if (!b) continue;
        const k = b[0].type + (b[0].k7 != null ? '/' + b[0].k7.toString(16) : ''), dx = (q.x - b[1]) / P, dy = (q.y - b[2]) / P; (T[k] = T[k] || []).push([Math.hypot(dx, dy), dx, dy]); } } }
  for (const k in T) { const r = T[k], q = i => { const a = r.map(v => v[i]).sort((x, y) => x - y); return [0, .5, .999].map(t => a[Math.floor(t * a.length)].toFixed(0)).join('／'); }; console.log(id, k, r.length + ' 発', '長さ', q(0), '横', q(1), '上', q(2)); } }
