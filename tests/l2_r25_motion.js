// 原作の速度指令と、噴射や射撃で実際に生じる運動量は分けて検証する。
const assert = require('node:assert/strict');
const VS = require('../src/vscene.js');
const {r25Aim, r25Speed} = VS.kit.l2t;
const raw = process.argv[2] && JSON.parse(require('fs').readFileSync(process.argv[2]));
let compared = 0;
if (raw) {
  assert.equal(raw.targets.length, 43);
  for (const [dx, dy, enemy, seed, frames, ax, ay] of raw.targets) {
    const [duration, x, y] = r25Aim(dx, dy, enemy, seed);
    assert.ok(duration === frames && x === ax && y === ay, `目標のずれ (${dx}, ${dy})、乱数 ${seed}`);
  }
  assert.deepEqual(raw.motion.map(rows => rows.length), [211, 121, 241, 241]);
  for (const rows of raw.motion) for (let i = 1; i < rows.length; i++) {
    const prev = rows[i-1], cur = rows[i];
    for (let k = 0; k < 2; k++) assert.equal(16 * r25Speed(prev[k] / 16, cur[k+2]), cur[k]);
    compared++;
  }
  console.log('R25 の目標選択 ' + raw.targets.length + ' 回、速度 ' + compared + ' 更新を原作と照合');
}
// 0 と 1 はともに次の拍に再選択。負の加速は小さい側に丸める。
assert.deepEqual(r25Aim(320, -224, false, 3), [1, 4, -4]);
assert.deepEqual(r25Aim(-320, 224, false, 0), [1, -4, 4]);
assert.deepEqual(r25Aim(-6.4375, 1.8125, true, 144), [1, 2, -4]);
assert.deepEqual(r25Aim(-8.3125, 29.1875, true, 103), [4, 2, -4]);
assert.equal(r25Speed(-4, -3), -4);
assert.equal(r25Speed(4, 2), 4);

// 任務 5 の発進後 20 秒。被弾を除外し、機体間の力積は 3 機の合計で相殺する。
const {GM, launchTeam} = require('./world.js');
const S = require('../src/sim.js');
// 追突の初期条件を固定する。長時間の追従だけでは、丸めや射撃で経路が変わって接触しないことがある。
function approachPair(w) {
  const [leader, rear] = w.st.allies, a = leader.w.m, b = rear.w.m, {px, vpf} = S.gameUnits('l2');
  const dx = a.x + a.P.box[0] - b.P.box[2] - px / 4 - b.x, dy = a.y - b.y;
  rear.x += dx; rear.y += dy;
  b.x += dx; b.y += dy;
  for (const f of b.feet) {
    f.x += dx; f.y += dy;
    if (f.mass) { f.px += dx; f.py += dy; }
  }
  // 後続は 4 px/f、先頭は 3 px/f。すき間は 1/4 px。
  for (const [body, speed] of [[a, 3], [b, 4]]) {
    const dv = speed * vpf - body.vx;
    body.vx += dv;
    for (const f of body.feet) if (f.mass) f.pvx += dv;
  }
}
function flight(move, approach = false) {
  const w = launchTeam(5), {vpf} = S.gameUnits('l2');
  if (approach) approachPair(w);
  const launch = S.launcher;
  const states = new Map(w.st.allies.map(a => [a.w.m, {shots:0, speed:0, thrust:0}]));
  let residual = 0, contacts = 0;
  const momentum = b => [0, 1].map(i => S.trunkM(b) * (i ? b.vy : b.vx)
      + b.feet.reduce((p, f) => p + (f.mass ? b.P.mFoot * (i ? f.pvy : f.pvx) : 0), 0));
  S.launcher = (body, ...args) => {
    const fire = launch(body, ...args), state = states.get(body);
    if (!state) return fire;
    return (x, y, kg, ux, uy) => {
      state.shots++;
      state.kick[0] -= kg * ux;
      state.kick[1] -= kg * uy;
      return fire(x, y, kg, ux, uy);
    };
  };
  try {
    for (let i = 0; i < (approach ? 2 : 1200); i++) {
      for (const [b, s] of states) {
        s.p = momentum(b); s.kick = [0, 0]; s.jet = [0, 0];
      }
      for (let j = 0; j < 4; j++) {
        GM.tick(w, {mx:move(i), aimX:w.m.x+10, aimY:w.m.y});
        for (const [b, s] of states) for (const t of b.thr) {
          s.jet[0] += t[2] * GM.DT;
          s.jet[1] += t[3] * GM.DT;
        }
      }
      const sum = [0, 0];
      let contact = false;
      for (const [b, s] of states) for (const [k, p] of momentum(b).entries()) {
        const unit = b.P.M * vpf;
        const transfer = p - s.p[k] - s.jet[k] - s.kick[k];
        sum[k] += transfer;
        if (Math.abs(transfer) > 1e-7) contact = true;
        // 追突後は他機からの力積で目標速度を超え得る。接触前の飛行を比較する。
        if (!contact && !contacts) {
          s.speed = Math.max(s.speed, Math.abs(p) / unit);
          s.thrust = Math.max(s.thrust, Math.abs(s.jet[k]) / unit);
        }
      }
      if (contact) contacts++;
      residual = Math.max(residual, Math.hypot(...sum));
      w.m.hp = w.m.hpMax;
      w.shots.length = 0;
    }
  } finally {
    S.launcher = launch;
  }
  assert.equal(states.size, 3);
  if (!approach) for (const s of states.values()) {
    assert.ok(s.shots > 0);
    assert.ok(Math.abs(s.speed - 4) < 1/16 && Math.abs(s.thrust - 4/16) < 1/16);
    console.log('R25 の接触前の重心の最大速度 ' + s.speed.toFixed(4) + ' px/f、噴射による最大速度変化 ' + s.thrust.toFixed(4)
        + ' px/f、20 秒間で ' + s.shots + ' 発');
  }
  console.log('3 機で力積を交換した更新 ' + contacts + ' 回、運動量収支の最大誤差 ' + residual.toExponential(2) + ' N·s');
  assert.ok(residual < 1e-7);
  return contacts;
}
// 静止した場合と、4 秒ごとに右入力と惰性飛行を切り替えた場合を比較する。
// いずれも運動量の収支を調べ、追突の条件では力積の交換も確認する。
flight(() => 0);
flight(i => i % 480 < 240 ? 1 : 0);
assert.ok(flight(() => 0, true) > 0);
