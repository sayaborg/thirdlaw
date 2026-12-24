// 試作：任務 7 の下へ流れる空気の段 n の中で、上だけ・上＋跳ぶ（検証 623 章。l2zgboost.py と同じ組）。使い方：node romtools/scratch/verify/zgboost_proto.js [sim.js の写し] 段…
const a = process.argv.slice(2), P0 = '../../../'; if (isNaN(a[0])) { const p = require('path').resolve(a.shift()); require.cache[require.resolve(P0 + 'src/sim.js')] = { id: p, filename: p, loaded: true, exports: require(p) }; }
const S = require(P0 + 'src/sim.js'), { play } = require(P0 + 'tests/world.js'), PX = S.gameUnits('l2').px, V = PX * 60;
for (const n of a.map(Number)) for (const [name, i] of [['離す', {}], ['上', { my: 1 }], ['上＋跳ぶ', { my: 1, jump: true }], ['右', { mx: 1 }], ['右＋跳ぶ', { mx: 1, jump: true }], ['左＋跳ぶ', { mx: -1, jump: true }]]) {
  const w = play('l2:7', { enter: false }), m = w.m; S.setSolids([[-1e5, 1e5, -1e5 + 1, -1e5]]); if (S.getG()) S.setGravity(0); w.sides = w.sideS = null; m.x = m.y = m.vx = 0;
  const air = n / 4; w.air = { vx: 0, vy: -air * V, k: m.P.zgA / (4 * V) }; m.vy = 0; const st = q => { m.hp = 1e9; w.enemies.length = 0; S.step(w, q, 1 / 240); };
  for (let k = 0; k < 240; k++) st({ }); m.y = m.x = 0; const o = [];
  for (let f = 1; f <= 200; f++) { for (let k = 0; k < 4; k++) st({ ...i, jumpPressed: i.jump && f === 1 && k === 0 }); if (f === 50 || f === 120 || f === 200) o.push(`${f}f ${(m.x / PX).toFixed(0)},${(-m.y / PX).toFixed(0)}（${(m.vx / V).toFixed(2)},${(-m.vy / V).toFixed(2)}）`); }
  console.log('段', n, name, o.join(' '), '燃料', m.fuel.toFixed(2), '体', (m.th * 57.3).toFixed(0)); }
