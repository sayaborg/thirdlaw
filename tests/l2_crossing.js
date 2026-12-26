// 同じ 1/60 秒の中で実弾と誘導弾が動く。距離は px、速度は px/f、上向きを正とする。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px, vpf } = S.gameUnits('l2');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
let trials = 0;
function scene() {
  const w = play('l2:3', { enter: false });
  S.setSolids([]);
  const x = w.m.x + 56 * px, y = w.m.y;
  T.l2msl(w.st, w, x, y, 1, -4, T.MSLPW.r14);
  return { w, e: w.st.act.at(-1), x, y };
}
// 水平方向の鏡映と両者に共通の速度を加えても接触時刻は変わらない。
// 実際の 4 刻みと 1/60 秒の一括計算（高速弾は内部でさらに分割）を照合する。
for (const face of [1, -1]) for (const drift of [-4, 0, 4]) for (const whole of [false, true]) {
  function run(x0, speed, vx, y0, vy, time, wait = 0, delay = false) {
    const { w, e, x, y } = scene();
    const X = u => x + face * px * u;
    const Y = v => y + px * v;
    Object.assign(e, { y: Y(y0), vx: face * (vx + drift), vy: -vy });
    if (delay) e.bornF++;
    const { pw, pt, bd } = S.L2WPN['MG-100'];
    const b = { x: X(x0 + drift * wait), y, vx: face * (speed + drift) * vpf, vy: 0,
      launchWait: wait / 60, life: 0.2, own: 1, pw, pt, wdB: bd, box: null };
    w.shots = [b];
    if (whole) S.step(w, {}, 1 / 60); else tick(w, {});
    const hit = time !== null;
    assert.equal(e.hp <= 0, hit, [face, drift, whole, x0, speed, vx, y0, vy, time, wait].join(' '));
    assert.equal(w.shots.includes(b), !hit);
    const t = time ?? 1;
    near(b.x, X(x0 + speed * (t - wait) + drift * t));
    if (hit || !whole) {
      const moved = delay ? 0 : t;
      near(e.x, X((vx + drift) * moved));
      near(e.y, Y(y0 + vy * moved));
    }
    trials++;
  }
  // 半幅 8。x が先に入る場合と y が先に入る場合。初期位置を固定すると両方外す。
  run(-16, 16, -2, 10, -4, 0.5);
  run(-16, 16, -2, 7, 4, null);
  run(-20, 40, 0, -12, 24, 0.3);
  run(-20, 40, 0, 18, -20, 0.5);
  run(-40, 80, 0, 16, -32, 0.4);
  run(-20, 40, 0, 0, 32, null);   // 弾が来る前に射線を離れる
  run(-20, 40, 0, 8, 0, null);    // 辺をなぞるだけ
  run(-20, 16, -8, 0, 0, 0.5);   // 正面から接近
  run(-20, 16, 16, 0, 0, null);  // 同じ速さで飛ぶ
  run(-20, 0, -16, 0, 0, 0.75);  // 静止した弾へ誘導弾が接近
  run(-20, 40, -8, 0, 0, 17 / 24, 0.55);
  run(-30, 16, -8, 0, 0, null, 0, true);  // まだ発射器にある
}
// 燃焼終了の前後で、迎撃用の予測と実際の 1 フレーム後の位置・速度が一致する。
for (const ph of ['line', 'home', 'free', 'push']) for (const fuel of [0, -1]) {
  const { w, e, x, y } = scene();
  Object.assign(e, { ph, fuel, vy: 1, vx: 1, turn: 0 });
  const predicted = e.flightAt(e, 1);
  const dv = ph === 'free' || (fuel < 0 && ph !== 'push') ? S.getG() / (60 * vpf) : 0;
  near(e.flightAt(e, 0.5).y, y - (0.5 + dv / 8) * px);
  tick(w, {});
  near(e.x, x + px); near(e.y, y - (1 + dv / 2) * px); near(e.vy, 1 + dv);
  near(e.x, predicted.x); near(e.y, predicted.y); near(e.vy, predicted.vy);
  trials++;
}
console.log('同時に動く実弾と誘導弾の接触時刻・位置・燃焼終了', trials, '条件');
