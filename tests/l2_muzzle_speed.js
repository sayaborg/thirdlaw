// レイノス2。発射直前の銃口の速度を微小時間の位置差から独立に求める。
const S = require('../src/sim.js'), { play } = require('./world.js');
const assert = require('node:assert/strict');
const { vpf } = S.gameUnits('l2');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
function velocity(m, turn) {
  const h = 1e-6;
  const pos = dt => S.frame({ ...m, x: m.x + m.vx * dt, y: m.y + m.vy * dt,
    th: m.th + m.om * dt, aim: m.aim + turn * dt, rc: m.rc + m.rcv * dt }).muz;
  const a = pos(-h), b = pos(h);
  return [(b[0] - a[0]) / (2 * h), (b[1] - a[1]) / (2 * h)];
}
let trials = 0;
const w = play('l2:7', { enter: false }), m = w.m;
for (const name of ['MG-100', 'ASR-15', 'PR-AT2', 'SG-V20', 'GG-5714', 'A101-BZ']) {
  const q = S.L2WPN[name];
  for (const side of [1, -1]) for (const angle of [-.48, .39]) for (const shield of [false, true])
    for (const [om, turn, rcv] of [[0, 0, 0], [2, 0, 0], [0, -4, 0], [0, 0, -1.3], [-3, 5, 2]]) {
      w.shots = []; m.ev = [];
      const aim = side === 1 ? angle : Math.PI - angle;
      Object.assign(m, { facing: side, aim, vx: 4 * vpf, vy: -7, th: .17, om, rc: .08, rcv, shield, wv: S.l2Arms([name]) });
      const [vx, vy] = velocity(m, turn), fr = S.frame(m, turn);
      S.KITS.l2.shoot({ w, m, dt: 1 / 240, fr, HALF_F: 1 / 120 }, name, true, true);
      assert.equal(w.shots.length, q.n);
      for (const s of w.shots) {
        const dt = s.launchWait + s.releaseF / 60;
        close(s.x, fr.muz[0] + vx * dt);
        close(s.y, fr.muz[1] + vy * dt);
        close(Math.hypot(s.vx - vx, s.vy - vy), q.v * vpf);
      }
      trials++;
    }
}
// 実際の照準入力で回した一刻みの速度が発射まで渡ることを確認する。
for (const a of [-.45, .45]) for (const up of [-1, 1]) {
  const scene = play('l2:1', { enter: false }), body = scene.m;
  const name = 'MG-100', dt = 1 / 240;
  Object.assign(body, { aim: a, facing: 1, th: .12, om: -.7, rc: .05, rcv: 1.2, vx: 1.5, vy: 0, wv: S.l2Arms([name]) });
  const old = { ...body };
  S.step(scene, { fire: true, aimX: old.x + 40, aimY: old.y + 40 * up }, dt);
  const turn = (body.aim - a) / dt;
  const shot = scene.shots.find(s => s.own);
  assert.ok(shot && turn * up > 0);
  const [vx, vy] = velocity({ ...old, aim: body.aim }, turn);
  close(Math.hypot(shot.vx - vx, shot.vy - vy), S.L2WPN[name].v * vpf);
  trials++;
}
console.log('胴の回転・照準の旋回・銃身の後退を含む射出速度', trials, '条件');
