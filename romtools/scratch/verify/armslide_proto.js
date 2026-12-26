// 試作：レイノス2 の反動の大きい武器で、撃ち続けた時の 15 f ごとの横の動き px（検証 615 章。原作 ROM の計測は l2armmove.py）。弾は足さない。使い方：node armslide_proto.js 武器名…
const A = require('../../../src/sim.js'), { play, GM } = require('../../../tests/world.js'), U = A.gameUnits('l2'), PER = Math.round(1 / 60 / GM.DT);
for (const nm of process.argv.slice(2)) { const o = []; for (const [t, pre, inp, F] of [['立つ', 0, { fire: true }, 1], ['歩く', 240, { mx: 1, fire: true }, 1], ['逆', 240, { mx: -1, fire: true }, -1]]) {
  const w = play('t:flat', { mech: 'l2', gear: { l2: [nm, ...A.l2Start().slice(1)] } }), m = w.m; w.ghost = true; const st = (i, G) => { m.hp = m.hpMax; for (let k = 0; k < PER; k++) GM.tick(w, { ...i, noBrake: true, firePressed: !!i.fire && k === 0, aimX: m.x + G * 30, aimY: m.y }); };
  for (let f = 0; f < 60; f++) st({}, 1); for (let f = 0; f < pre; f++) st({ mx: 1 }, 1); const x = m.x, T = []; 
  for (let f = 0; f < 90; f++) { st(inp, F); if (f % 15 === 14) T.push(Math.round((m.x - x) / U.px)); } o.push(t + ' ' + T.join(' ')); } console.log(nm, o.join(' | ')); }
