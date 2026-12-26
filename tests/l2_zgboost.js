// 任務7。レイノス2 の標準機、熱の単位は原作の gbr+178。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const { play, frame, GM } = require('./world.js');
const { vpf } = S.gameUnits('l2');

function space(wind, mech = 'l2') {
  const w = play('l2:7', { enter: false, mech }), m = w.m;
  S.setSolids([[-1e5, 1e5, -1e5 + 1, -1e5]]);
  S.setGravity(0);
  w.sides = w.sideS = null;
  w.enemies.length = 0;
  m.x = m.y = m.vx = m.vy = 0;
  if (wind != null) w.air = { vx: 0, vy: -wind * vpf, k: m.P.zgA / (4 * vpf) };
  function run(input, frames) {
    for (let i = 0; i < frames * 4; i++) S.step(w, input, 1 / 240);
  }
  run({}, 60);
  return { m, run, heat: () => Math.round((1 - m.fuel) * 12544) };
}

for (const [input, cooling] of [[{}, 64], [{ jump: true }, 64], [{ mx: 1 }, 12]]) {
  const { run, heat } = space();
  run({ mx: 1, jump: true }, 20);
  assert.equal(heat(), 1600);
  run(input, 1);
  assert.equal(heat(), 1600, '加速をやめた直後');
  run(input, 1);
  assert.equal(heat(), 1600 - cooling, '方向入力の有無で冷却速度が変わる');
}
const normal = space(4);
normal.run({ my: 1 }, 120);
assert.equal(normal.heat(), 0);
assert.ok(normal.m.vy <= 0, '段16の気流の中では通常噴射だけで上がれない');
const { m, run, heat } = space(4);
const main = S.zgThrusters(m.P, 0)[0].T;
run({ my: 1, jump: true }, 120);
assert.ok(m.vy > 0 && m.zgBoost, '上＋ジャンプで向かい風の中でも上昇');
assert.equal(m.zg.TH[0].T, main, '主噴射の上限は固定');
run({ my: 1, jump: true }, 37);
assert.ok(m.hot && heat() >= 12520, '連続加速で過熱');
run({ mx: 1, jump: true }, 1);
assert.ok(!m.zgBoost && !m.thr.length, '過熱中は噴射できない');
run({}, 522);
assert.ok(!m.hot && heat() === 0, '冷却完了');
run({ mx: 1, jump: true }, 1);
assert.ok(m.zgBoost && heat() === 80, '再点火');
console.log('ok  無重力の加速・過熱・冷却・再点火');

// 無風での過熱直後。位置は機体の中心、速度は原作の1/256 px/f単位。
for (const speed of [2040, -2040, 1024, -1024, 256, -256, 16, -16, 8, -8, 4, -4, 3, -3, 1, -1, 0]) {
  const { m, run, heat } = space();
  m.hot = true;
  m.fuel = 1 - 12536 / 12544;
  m.vx = speed * vpf / 256;
  m.vy = -m.vx;
  for (const foot of m.feet) {
    foot.pvx = m.vx;
    foot.pvy = m.vy;
  }
  const x = m.x;
  for (let f = 1; f <= 60; f++) {
    run({ mx: 1, jump: true }, 1);
    const v = speed;
    assert.ok(Math.abs(m.vx * 256 / vpf - v) < 1e-6 && Math.abs(m.vy * 256 / vpf + v) < 1e-6, '真空で噴射できない間は両軸の速度を保つ');
    assert.ok(!m.thr.length && heat() === 12536 - 24 * f);
  }
  if (speed === 2040) assert.ok(Math.abs((m.x - x) * 60 / vpf - 478.125) < 1e-6, '無風で60フレーム進む距離');
}
console.log('ok  過熱中の等速運動と冷却');

// 上昇加速の直前から動いていないマウス。照準が水平のままだと肩の噴射で上向きの力を出せない。
for (const side of [-1, 1]) {
  for (const mode of ['停止中', '手動', '射撃', '主砲', '副武器', '固定']) {
    const { m, run } = space(4);
    const aim = { aimX: side * 1000, aimY: m.y };
    run(aim, 60);
    m.aimLock = mode === '固定';
    run({ ...aim, my: 1, jump: true, idleAim: mode !== '手動',
      fire: mode === '射撃', cannon: mode === '主砲', subs: mode === '副武器' ? [1] : [] }, 60);
    assert.ok(m.zgBoost && m.facing === side, mode);
    if (mode === '停止中') assert.ok(m.vy > 0 && Math.sin(m.aim) > .95, '肩を上げて段16の気流を上昇');
    else assert.ok(Math.abs(Math.sin(m.aim)) < .2, mode + 'では水平照準を維持');
  }
}
{
  const { m, run } = space(4);
  const up = { my: 1, jump: true };
  const toggle = () => run({ ...up, lockPressed: true }, 1 / 4); // 押した瞬間の物理更新1回だけ
  run(up, 40);
  assert.ok(Math.sin(m.aim) > .95);
  toggle();
  run(up, 35);
  assert.ok(m.aimLock && Math.abs(Math.sin(m.aim)) < .1, 'マウスなしでも照準固定で肩を下げる');
  toggle();
  run(up, 35);
  assert.ok(!m.aimLock && Math.sin(m.aim) > .95, '固定を解除すると上昇用の姿勢に戻る');
}
console.log('ok  上昇加速中の自動照準と手動操作の優先');

// 無風。原作の各軸の目標は斜めでも通常 4、加速中 8 px/f（l2zgboost.py --axes）。
for (const body in S.L2BODY) {
  const mech = body === '1' ? 'l2' : 'l2b' + body;
  for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const { m, run } = space(undefined, mech);
    const main = S.zgThrusters(m.P, 0)[0].T;
    const cruise = space(undefined, mech);
    cruise.run({ mx, my, idleAim: true }, 240);
    assert.equal(cruise.heat(), 0);
    assert.equal(cruise.m.zg.TH[0].T, main);
    assert.ok(Math.abs(cruise.m.vx / vpf - 4 * mx) < .05 && Math.abs(cruise.m.vy / vpf - 4 * my) < .05,
      mech + ' 通常噴射 ' + [mx, my]);
    run({ mx, my, jump: true, idleAim: true }, 100);
    assert.equal(m.zg.TH[0].T, main);
    assert.ok(Math.abs(m.vx / vpf - 8 * mx) < .15 && Math.abs(m.vy / vpf - 8 * my) < .15, mech + ' ' + [mx, my]);

    // 通常制動。肩と脚の動きによる胴の揺れを含めて測る。原作は 60 f 後に各軸 7.0625 px/f。
    const x = m.x, y = m.y;
    run({}, 60);
    const speed = 8 - 60 * 4 / 256;
    const travel = 450; // l2coast.py の右下への加速後に両軸で実測。
    for (const [dir, v, d] of [[mx, m.vx, m.x - x], [my, m.vy, m.y - y]]) {
      assert.ok(Math.abs(v / vpf - dir * speed) < .08, mech + ' 減速 ' + [mx, my]);
      assert.ok(Math.abs(d * 60 / vpf - dir * travel) < 4, mech + ' 惰性移動 ' + [mx, my]);
    }
  }
}
console.log('ok  無重力の通常噴射・加速・制動 8 機 × 8 方向');

// 方向は押したまま加速だけをやめる。横は慣性を残し、縦は通常速度に戻る。
for (const mx of [-1, 1]) {
  for (const my of [-1, 1]) {
    const { m, run } = space();
    run({ mx, my, jump: true }, 100);
    run({ mx, my }, 60);
    assert.ok(Math.abs(m.vx / vpf - mx * 7.0625) < .4 && Math.abs(m.vy / vpf - my * 4) < .1, '通常噴射に戻す ' + [mx, my]);
  }
}

for (const jump of [true, false]) {
  for (const noBrake of [true, false]) {
    const { m, run } = space();
    run({ mx: 1, jump: true }, 100);
    run({ jump, noBrake }, 60);
    assert.ok(Math.abs(m.vx / vpf - (noBrake ? 8 : 8 - 60 * 4 / 256)) < .08, '方向を離した軸だけ制動する');
  }
}

// l2coast.py --wind。段16へ強まる気流だけを受ける。過熱中は噴射を使えない。
for (const hot of [false, true]) {
  const w = play('l2:7', { enter: false }), { m, st } = w;
  st.todo.forEach(t => { t.done = true; });
  const tick = () => frame(w, { mx: 0, my: 0, aimX: m.x + 30, aimY: m.y + 1 });
  for (let i = 0; i < 20; i++) tick();
  st.pull = 16;
  st.airV = 0;
  st.act = [];
  if (hot) { m.hot = true; m.fuel = 0; }
  const y = m.y, frames = hot ? 240 : 600;
  let original = 0, drop = 0, v = 0, drag = 0;
  // 過熱中は線形の抗力だけ。各拍の風速に対する厳密解を積み上げる。
  const k = m.P.zgA / (4*vpf*60), decay = Math.exp(-k);
  for (let f = 1; f <= frames; f++) {
    w.enemies.length = w.shots.length = 0;
    tick();
    original += Math.floor(f / 16) / 16;
    assert.equal(st.airV, f / 256);
    if (hot) {
      assert.ok(m.hot && !m.thr.length);
      const wind = Math.floor((f-1)/16) / 16;
      drag += wind + (v-wind)*(1-decay)/k;
      v = wind + (v-wind)*decay;
      assert.ok(Math.abs(m.vy/vpf + v) < .001);
    }
    drop = (y - m.y) * 60 / vpf;
    if (f % 60 === 0) assert.ok(Math.abs(drop - (hot ? drag : original)) < (hot ? .25 : 1 + f / 60), f + ' f の落下 ' + drop + ' px');
  }
  console.log('ok  気流', hot ? '過熱' : '通常', frames, 'f 落下', drop.toFixed(1), 'px、原作', original, 'px');
}

// 任務 7 で 50 f 上昇。段 16 は原作 182 px、段 24 は 82 px。
for (const [pull, height] of [[16, 182], [24, 82]]) {
  const w = play('l2:7', { enter: false }), { m, st } = w;
  const tick = keys => frame(w, { aimX: m.x + 30, aimY: m.y + 1, ...keys });
  for (let i = 0; i < 20; i++) tick();
  st.pull = pull;
  st.airV = pull / 4;
  tick();
  const y = m.y, hp = m.hp;
  for (let i = 0; i < 50; i++) tick({ my: 1, jump: true, idleAim: true });
  const rise = (m.y - y) * 60 / vpf;
  assert.equal(m.hp, hp);
  assert.ok(Math.abs(rise - height) < 25 && Math.abs(m.vy / vpf - (8 - pull / 4)) < .2);
  console.log('ok  気流の段', pull, '上昇', rise.toFixed(1), 'px');
}

// 磁石の靴で接地し、離床時に姿勢と入力を変える。接地前の噴射は再使用しない。
for (const n of [5, 6]) for (const mx of [0, -1, 1]) {
  const w = play('l2:'+n), m = w.m;
  let landed = false, before, airborne = false;
  for (let i = 0; i < 900; i++) {
    const supported = S.planted(m), j = m.zgImp || 0;
    if (!landed && !supported) before = m.zg;
    GM.tick(w, {mx: i > 615 ? mx : 0, my: 0, jumpPressed: i === 600, jump: i >= 600 && i < 640,
      aimX: m.x+9, aimY: m.y, crouch: i < 480});
    const impulse = m.thr.reduce((sum, t) => sum + GM.DT * Math.hypot(t[2],t[3]), 0);
    assert.ok(Math.abs((m.zgImp || 0) - j - impulse) < 1e-6, 'この物理ステップの力と噴射の積算値が一致');
    if (supported) {
      landed = true;
      assert.ok(!m.zg && !m.thr.length);
    } else if (landed && i > 600 && m.zg) {
      assert.ok(before && before !== m.zg && m.zgN === 1);
      const force = m.thr.reduce((sum, t) => sum + t[mx ? 2 : 3], 0);
      assert.ok(mx ? mx * force > 0 : force < 0, '離床直後の入力または上昇に対する制動');
      airborne = true;
      break;
    }
  }
  assert.ok(airborne);
}
console.log('ok  甲板での噴射停止と離床直後の再計算');

const momentum = m => S.trunkM(m)*m.vx + m.feet.reduce((p, f) => p + (f.mass ? f.pvx*m.P.mFoot : 0), 0);
// 1 フレームの途中で照準だけを反転。機体座標を左右反転しても、進行方向に噴射する指令を保つ。
for (const dir of [-1, 1]) for (const flip of [1, 2, 3]) {
  const {m, run} = space();
  run({aimX: 30*dir, aimY: .5}, 60);
  for (let i = 0; i < 4; i++) {
    const face = i < flip ? dir : -dir, p = momentum(m);
    run({mx: dir, aimX: m.x + 30*face, aimY: m.y + .5}, .25);
    const force = m.thr.reduce((sum, q) => sum + q[2], 0);
    assert.equal(m.facing, face);
    assert.ok(force * dir > 0, '向きが替わっても移動入力は同じ');
    assert.ok(Math.abs(momentum(m)-p - force*GM.DT) < 1e-6);
  }
}
console.log('ok  振り向き直後の推力と運動量 6 条件');

// 加速の開始と解除を 1 フレーム内の各時点で試す。熱・出力・実際の力積を同じ刻みで測る。
for (const direction of [-1, 1]) for (const on of [false, true]) for (const at of [1, 2, 3]) {
  const {m, run} = space(), aim = {aimX: 100*direction, aimY: .5};
  run(aim, 60);
  const jets = S.zgThrusters(m.P, 0);
  let gain;
  for (let i = 0; i < 4; i++) {
    const jump = i < at ? !on : on, fuel = m.fuel, p = momentum(m);
    if (i === 0 || i === at) {
      // 横は原作の最大加速、縦はわずかな上下動への制動。
      const ay = Math.min(Math.abs(m.vy)/vpf, 4/256);
      gain = Math.hypot(jump ? 1.5 : .375, ay)*vpf*60/m.P.zgA;
    }
    run({...aim, mx: direction, jump}, .25);
    assert.equal(m.zgBoost, jump);
    assert.ok(Math.abs((fuel-m.fuel)*12544 - (jump ? 20 : 0)) < 1e-6);
    for (const [j, q] of m.thr.entries()) {
      const limit = jets[j].T * (j ? gain : 1);
      assert.ok(Math.abs(m.zg.TH[j].T - limit) < 1e-6);
      assert.ok(Math.hypot(q[2],q[3]) <= limit + 1e-6);
    }
    const fx = m.thr.reduce((sum, q) => sum + q[2], 0);
    assert.ok(fx * direction > 0);
    assert.ok(Math.abs(momentum(m) - p - fx*GM.DT) < 1e-6);
  }
}
console.log('ok  加速の開始・解除と熱の変化 12 条件');
