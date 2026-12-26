// 腕を回す前の角度、支点からの射出位置、反動の作用点を同じ弾で照合する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), {kit} = require('../src/vscene.js');
const {launchTeam} = require('./world.js');
const rows = process.argv[2] && JSON.parse(require('node:fs').readFileSync(process.argv[2]));
const {px} = S.gameUnits('l2'), T = kit.l2t, launch = S.launcher;
const w = launchTeam(5), a = w.st.allies[0];
let count = 0, changed = 0, worst = 0;
function compare(before, after, face, shot, dx, dy, h, nextH) {
  const t = before * Math.PI / 512, dir = Math.sign(after - before);
  // 的の位置は回転方向を指定するための試験値。比較するのは、回転前に撃った弾。
  const target = {x: a.x + face * px, y: a.y + (20 - dir * 240) * px, hb: [[0,0,0,0]]};
  Object.assign(a, {face, arm: before, gun: before, gunRate: 0, tg: target, fireRoot: h, armHeight: nextH, gc: 0});
  const calls = count;
  S.launcher = (body, pivot, rate) => {
    const fire = launch(body, pivot, rate);
    return (x, y, kg, ux, uy) => {
      assert.equal(body, a.w.m);
      const err = Math.hypot((x - a.x) / px - dx / 16, (a.y - y) / px - dy / 16 + h);
      worst = Math.max(worst, err);
      assert.ok(err < 0.09);
      assert.ok(Math.abs(Math.atan2(-uy, face * ux) * 512 / Math.PI - shot) < 1e-7);
      assert.ok(Math.abs((x - pivot[0]) / px - face * 12 * Math.cos(t)) < 1e-7);
      assert.ok(Math.abs((y - pivot[1]) / px + 12 * Math.sin(t)) < 1e-7);
      const {vx, vy, om} = body, m = S.trunkM(body);
      const v = fire(x, y, kg, ux, uy);
      assert.ok(Math.hypot(m * (body.vx - vx) + kg * ux, m * (body.vy - vy) + kg * uy) < 1e-7);
      assert.ok(Math.abs(body.P.I * (body.om - om) + kg * ((x-body.x)*uy - (y-body.y)*ux)) < 1e-7);
      count++;
      return v;
    };
  };
  T.allyGun(w.st, w, a, a, T.AGUN.r25, face);
  assert.equal(count, calls + 1);
  if (dir) {
    assert.equal(Math.sign(a.gun - before), dir);
    changed++;
  }
}
try {
  if (rows) {
    for (const row of rows) compare(...row.slice(4));
    assert.equal(count, 44);
    assert.equal(changed, 21);
  } else {
    for (const f of [-1, 1]) for (const d of [-1, 1]) compare(0, d * 24, f, 0, f * 192, 0, 31, 30);
  }
} finally {
  S.launcher = launch;
}
console.log('R25 の射出', count, '発、直後に回転', changed, '回、最大位置誤差', worst.toFixed(4), 'px');
