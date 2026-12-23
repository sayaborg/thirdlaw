// レイノス2 の緑の艇の爆弾 r4b：地面に着いた時と、地雷になったあとの、中心から真下の地面までの px（検証 454 章。実機は l2floorgap.py）
// 使い方：node l2mine_proto.js [f 数]。自機を順に運んで艇に落とさせ、茶の爆弾は緑に替える
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = 0.14, N = +process.argv[2] || 12000;
const w = play('l2:4', { enter: false }), s = w.st, c = {}, hs = {}, seen = new Map(); w.ghost = 1; let log = 0;
const gap = e => { let d = 0; if (A.solidAt(e.x, e.y)) { while (d < 60 && A.solidAt(e.x, e.y + d * PX)) d += 0.25; return -d; } while (d < 60 && !A.solidAt(e.x, e.y - d * PX)) d += 0.25; return d; };
for (let f = 0; f < N; f++) {
  if (f % 300 === 0) { w.m.x = Math.min(s.X(s.W - 400), w.m.x + 200 * PX); const g = A.groundAt(w.m.x, s.Y(0)); if (g > -1e8) w.m.y = g + 40 * PX; w.m.vx = w.m.vy = 0; }
  for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
  for (const e of w.enemies) if (e.h === 'r3b' && !e.ph) e.h = 'r4b';   // 茶の爆弾を緑に替える（同じ係 r4bomb。落ち方と着く時の行だけが替わる）
  for (const e of w.enemies) { hs[e.h] = 1; if (e.h !== 'r4b') continue; const d = gap(e), o = seen.get(e);
    if (o && o[0] !== e.ph && log++ < 12) console.log('f', f, o[0], o[1], '→', e.ph, d); seen.set(e, [e.ph, d]); if (e.ph) { const k = e.ph + ' ' + Math.round(d); c[k] = (c[k] || 0) + 1; } } }
console.log(Object.keys(hs).join(' '), '地図の横', Math.round(s.mx(w.m.x)), c);
