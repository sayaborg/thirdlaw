// 任務 6 の艇。視野やカメラが変わっても移動量と速度変化は噴射の上限内に保つ。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px } = S.gameUnits('l2');
const bounds = [[0.5, 0.5, 1], [1, 1, 1], [1.5, 1.5, 2], [2, 2, 2], [3, 2.5, 3]];
let trials = 0;
for (const kind of ['r18', 'r31']) for (const side of [-1, 1]) {
  const w = play('l2:6', { enter: false }), s = w.st;
  S.setSolids([]);
  for (let level = 0; level < 5; level++) {
    const [maxX, maxY, thrust] = kind === 'r18' ? bounds[level] : [3, 2, 2];
    const e = { h: kind, x: w.m.x + side * 700 * px, y: S.origY(w.m) + side * 500 * px,
      hp: 300, age: 0, gl0: level, face: -1, par: 0 };
    const update = kind === 'r18' ? T.L2H.r18 : T.L2MINE.r31.go;
    let vx, vy;
    for (let i = 0; i < 320; i++) {
      const { x, y } = e;
      if (i % 80 === 0) s.camL = s.mx(x) + (i % 160 ? 900 : -s.vw / 2);
      update(s, w, e);
      e.age++;
      const dx = (e.x - x) / px, dy = (e.y - y) / px;
      assert.ok(Math.abs(dx) <= maxX + 1e-8 && Math.abs(dy) <= maxY + 1e-8);
      if (i) assert.ok(Math.max(Math.abs(dx - vx), Math.abs(dy - vy)) <= thrust / 16 + 1e-8);
      vx = dx; vy = dy;
      trials++;
    }
    assert.ok(Math.abs(e.x - w.m.x) < 700 * px);
    assert.ok(Math.abs(e.y - S.origY(w.m)) < 500 * px);
  }
}
// 歩兵の R28 は遠くに残っても、地図の反対側へ移さない。
for (const side of [-1, 1]) {
  const w = play('l2:1', { enter: false }), s = w.st;
  s.todo.forEach(t => { t.done = 1; });
  const o = s.d.l2.sp.find(q => q[7] === 'r28').slice();
  o[0] = s.camL + s.vw / 2 + side * 700;
  o[1] = s.camT + s.vh / 2;
  const e = T.L2MK(s, w, o), { x, y } = e;
  S.setSolids([]);
  tick(w, {});
  assert.ok(s.mine.includes(e) && e.x === x && Math.abs(e.y - y) <= px);
  trials++;
}
console.log('R18・R31 の移動量と速度変化、R28 の画面外の位置', trials, '条件');
