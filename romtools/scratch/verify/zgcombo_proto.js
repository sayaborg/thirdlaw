// 試作：無重力での操作の組み合わせ（検証 623 章。zgcombo.py と同じ組）。使い方：node romtools/scratch/verify/zgcombo_proto.js 面…
// 地形と敵の無い所で、重力 0 の面の自機を動かす。動いた量（px、縦は下が＋）と終わりの速さ（px/f）。
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const R = { mx: 1 }, L = { mx: -1 }, U = { my: 1 }, F = { fire: true }, J = { jump: true }, D = { dash: true }, o = (...a) => Object.assign({}, ...a);
const SETS = [['何も押さない 120', [[{}, 120]]], ['右 60・離す 120', [[R, 60], [{}, 120]]], ['撃つだけ 120', [[F, 120]]], ['撃つ＋右 60・撃つだけ 60', [[o(F, R), 60], [F, 60]]],
  ['右 60・左＋撃つ 60・撃つだけ 60', [[R, 60], [o(L, F), 60], [F, 60]]], ['右上 60・右だけ 60', [[o(R, U), 60], [R, 60]]], ['右 60・上だけ 60', [[R, 60], [U, 60]]],
  ['跳ぶだけ 120', [[J, 120]]], ['跳ぶ＋右 60・跳ぶだけ 60', [[o(J, R), 60], [J, 60]]], ['ダッシュ＋右 60・ダッシュだけ 60', [[o(D, R), 60], [D, 60]]]];
for (const id of process.argv.slice(2)) for (const [name, parts] of SETS) {
  const w = play(id, { enter: false }), m = w.m, PX = S.gameUnits(id.split(':')[0]).px, step = (i) => { m.hp = 1e9; w.enemies.length = 0; w.shots.length = 0; if (w.st) w.st.lost = null; S.step(w, i, 1 / 240); };
  S.setSolids([[-1e5, 1e5, -1e4 + 1, -1e4]]); if (S.getG() !== 0) S.setGravity(0); w.sides = w.sideS = null; m.x = 0; m.y = 0; m.vx = m.vy = 0;
  for (let k = 0; k < 480; k++) step({}); const out = []; let last = null;
  for (const [i, n] of parts) { const x = m.x, y = m.y; for (let k = 0; k < n * 4; k++) step({ ...i, firePressed: i.fire && k === 0 && !(last && last.fire), jumpPressed: i.jump && k === 0 && !(last && last.jump) }); last = i;
    out.push(`${((m.x - x) / PX).toFixed(0)},${(-(m.y - y) / PX).toFixed(0)}（終わり ${(m.vx / PX / 60).toFixed(2)},${(-m.vy / PX / 60).toFixed(2)}）`); }
  console.log(id, name, out.join(' → ')); }
