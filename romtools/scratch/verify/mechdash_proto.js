// 選べる全機体（game.js の MECHS）で、平地をダッシュ → 離す → 逆へダッシュ → 跳ぶ → 離す。使い方：node mechdash_proto.js [機体…]
//  出す値：ダッシュ 4 秒の最高の速さ m/s（目標 vDash）、離して 2 秒で滑る m、傾きの最大、倒れた回数（逆ダッシュと離す間を変えた 12 通り）
const A = require('../../../src/sim.js'), G = require('../../../src/game.js'), { play, frame } = require('../../../tests/world.js');
const only = process.argv.slice(2);
for (const k in G.MECHS) { if (only.length && !only.includes(k)) continue;
  let v = 0, slip = 0, tilt = 0, fell = 0;
  for (let q = 0; q < 12; q++) { const w = play('t:flat', { enter: false, mech: k }), m = w.m; let down = false;
    const run = (n, i) => { for (let f = 0; f < n; f++) { m.hp = m.hpMax; for (const e of w.enemies) e.hp = 0; frame(w, { aimX: m.x + 50 * (i.mx || m.facing), aimY: m.y, ...i, jumpPressed: i.jump && f === 0 }); tilt = Math.max(tilt, Math.abs(m.th)); down ||= Math.abs(m.th) > 1.2; } };
    run(60, {}); run(240, { mx: 1, dash: true }); v = Math.max(v, m.vx); const x = m.x; run(120, {}); slip = m.x - x;
    run(90 + 10 * q, { mx: -1, dash: true }); run(20, { mx: -1, dash: true, jump: true }); run(90 + 10 * q, { mx: -1, dash: true }); run(120, {}); if (down) fell++; }
  console.log(`${k} ${G.MECHS[k].name}：最高 ${v.toFixed(1)}（目標 ${A.PSETS[G.MECHS[k].pset].vDash.toFixed(1)}）、滑る ${slip.toFixed(0)} m、傾き ${tilt.toFixed(2)}、倒れた ${fell} / 12`); }
