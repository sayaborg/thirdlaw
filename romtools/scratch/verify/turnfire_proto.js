// 試作：歩いている向きと逆へ入力した時の、横の速さ（原作の 1 フレームの px）と、出したい加速・出た加速を並べる（検証 612 章）。使い方：node turnfire_proto.js [v|l|l2 …]
//  向き：すぐ＝入力の向きへすぐ（今の試作）、止まってから＝速さが 0 になるまで進む向きのまま（案 612.1 の見積もり。照準の入力だけで作る）
const A = require('../../../src/sim.js'), { play, GM } = require('../../../tests/world.js');
for (const g of process.argv.length > 2 ? process.argv.slice(2) : ['v', 'l', 'l2']) { const U = A.gameUnits(g), PER = Math.round(1 / 60 / GM.DT);
  for (const fire of [false, true]) for (const mx of [-1, 0]) for (const late of [false, true]) { const w = play('t:flat', { mech: g }), m = w.m; w.ghost = true; let sm = 0, sa = 0, n = 0;
    const st = (i, F) => { m.hp = m.hpMax; for (let k = 0; k < PER; k++) { GM.tick(w, { ...i, firePressed: !!i.fire && k === 0, aimX: m.x + F * 30, aimY: m.y }); } };
    for (let f = 0; f < 60; f++) st({}, 1); for (let f = 0; f < 240; f++) st({ mx: 1 }, 1); const x = m.x; let far = 0, z = null, T = [], v = m.vx;
    for (let f = 0; f < 600; f++) { st({ mx, fire }, late && m.vx > 0.05 * U.vpf && z === null ? 1 : -1); far = Math.max(far, m.x - x); if (z === null && m.vx <= 0.05 * U.vpf) z = f; if (f < 60) { sm += m.acmd || 0; sa += (m.vx - v) * 60; n++; } v = m.vx; if (f % 60 === 59) T.push((m.vx / U.vpf).toFixed(2)); }
    console.log(g, mx ? '逆を押す' : '離す　　', fire ? '撃つ　' : '撃たない', late ? '止まってから向く' : 'すぐ向く　　　　', '| 0 になる f', z, '| 行き過ぎ px', Math.round(far / U.px), '| 始めの 1 秒の加速 m/s² 出したい', (sm / n).toFixed(1), '出た', (sa / n).toFixed(1), '|', T.join(' ')); } }
