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
      const err = Math.hypot((x - a.x) / px - dx / 16, (a.y - y) / px - dy / 16);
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
    assert.equal(rows.length, 305);
    for (const row of rows) if (row[0] === 'r25') compare(...row.slice(4));
    assert.equal(count, 44);
    assert.equal(changed, 21);
  } else {
    for (const f of [-1, 1]) for (const d of [-1, 1]) compare(0, d * 24, f, 0, f * 192, -496, 31, 30);
  }
} finally {
  S.launcher = launch;
}
console.log('R25 の射出', count, '発、直後に回転', changed, '回、最大位置誤差', worst.toFixed(4), 'px');

// R26・R28・R32・艦の砲台。発射直前の姿勢を与えて、射出点と射出角を測る。
if (rows) {
  const s = w.st;
  w.refVx = 0;
  const counts = {}, error = {}, barrels = [0, 0];
  for (const [h, state, f, slot, u, , face, angle, dx, dy, height] of rows) {
    if (h === 'r25') continue;
    const gun = T.AGUN[h], x = s.X(s.camL + s.vw/2), y = s.Y(s.camT + s.vh/2);
    const e = {x, y, h, face, par: 0, hp: 200, hum: h === 'r26' || h === 'r32'};
    const tg = {x: x + 40 * face * px, y, hp: 200, hb: [[-px, -px, px, px]]};
    s.act = [tg];
    const q = {tg, gun: u, fireRoot: height, ph: h === 'r26' ? 'stand' : 'fly'};
    w.shots.length = 0;
    T.allyGun(s, w, e, q, gun, face);
    const desc = [h, state, f, slot].join(' ');
    assert.equal(w.shots.length, gun.at.length, desc);
    // 艦の砲台は二門。各弾を近い側の射出点と照合する。
    const err = w.shots.map(b => Math.hypot((b.x-x)/px - dx/16, (y-b.y)/px - dy/16));
    const hit = err.indexOf(Math.min(...err)), b = w.shots[hit];
    const a = Math.atan2(-b.vy, face*b.vx) * 512 / Math.PI;
    assert.ok(Math.abs(a - angle) < 1e-6 && err[hit] < .2, desc + ' ' + [a, angle, err[hit]]);
    if (h === 'r33') barrels[hit]++;
    counts[h] = (counts[h] || 0) + 1;
    error[h] = Math.max(error[h] || 0, err[hit]);
  }
  assert.deepEqual(counts, {r26: 12, r28: 4, r32: 21, r33: 224});
  assert.deepEqual(barrels, [112, 112]);
  console.log('味方の射出数', counts, '最大位置誤差 px', error);
}
