// 任務3の第1回戦。原作の発射位置・初速・誘導間隔を与え、以後の位置と速度を比較する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px } = S.gameUnits('l2');
const near = (v, ref) => Math.abs(v - ref) < 1e-7;

// 無入力で測った枠116。時刻は保存状態からのフレーム数、右・下が正。
const samples = [
  [10, 485, 213.125, -3, -0.25], [11, 482, 212.875, -2.9375, -0.25],
  [58, 411.5, 201.125, 0, -0.25], [59, 411.5, 200.875, 0, -0.25],
  [60, 411.5, 200.625, 0.25, -0.125], [80, 416.75, 198.25, 0.5, 0],
  [100, 427.25, 198.5, 0.75, 0.125], [140, 450.5, 206.875, 0.25, 0.375],
  [222, 432.5, 256.875, -0.75, 0.875]
].map(([f, ...q]) => [f, 116, ...q, 18, 439.125, 381.5]);
function compare(rows, continuous = false) {
  const w = play('l2:3', { enter: false }), s = w.st, m = w.m, shots = new Map();
  S.setSolids([]);
  const ox = m.x - 439.125 * px, oy = S.origY(m) + 381.5 * px;
  s.camL = s.mx(ox + 440 * px) - s.vw / 2; s.camT = s.my(oy - 224 * px) - s.vh / 2;
  let count = 0, errors = 0, launches = 0, max = 0;
  for (const [f, id, x, y, vx, vy, turn, tx, ty] of rows) {
    m.x = ox + tx * px;
    m.y += oy - ty * px - S.origY(m);
    const prev = shots.get(id);
    if (!prev || (continuous && prev.f < f - 1)) {
      launches++;
      shots.set(id, { f, x: ox + x * px, y: oy - y * px, vx, vy, turn, hp: 1, age: 0,
        ph: 'push', fuel: 480, pw: T.MSLPW.r14 });
      continue;
    }
    while (prev.f < f) {
      prev.age++; prev.f++;
      T.L2H.msl(s, w, prev);
    }
    assert.ok(prev.hp > 0);
    const dx = (prev.x - ox) / px - x, dy = (oy - prev.y) / px - y;
    max = Math.max(max, Math.hypot(dx, dy));
    count++;
    if (!near(dx, 0) || !near(dy, 0) || prev.vx !== vx || prev.vy !== vy) {
      if (!errors) console.log('最初の差', id, f, dx, dy, prev.vx - vx, prev.vy - vy, prev.ph, prev.hp);
      errors++;
    }
  }
  console.log('誘導弾', launches, '発、初期値を除く比較', count, '点、最大位置差', max.toFixed(4), 'px、相違', errors);
  assert.ok(count >= 8);
  assert.equal(errors, 0);
}
compare(samples);
if (process.argv[2]) compare(require('node:fs').readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1)
  .map(row => row.split(/\s+/).map(Number)), true);

// 実際の敵から撃ち出す。生まれた拍は銃口、次の拍に初速分だけ進む。
for (const [i, turn] of [30, 22, 18, 12, 8].entries()) {
  const w = play('l2:3', { enter: false });
  w.ghost = 1;
  w.st.gl = i + 1;
  for (let f = 0; f < 500 && !w.enemies.some(e => e.h === 'msl'); f++) tick(w, {});
  const q = w.enemies.find(e => e.h === 'msl'), foe = w.st.foe;
  assert.ok(q && foe);
  // R14 の装甲は幅24 px。脚と重ならない胴の中央で測る。
  const hull = foe.w.m;
  for (const face of [-1, 1]) {
    const hit = offset => S.bodyHit(hull, hull.P, ...S.frame(hull).loc([face * offset * px, 0]));
    assert.ok(hit(11.9375) && !hit(12.0625));
  }
  assert.equal(q.age, 0);
  assert.equal(q.turn, turn);
  // 絵と同じように重心を中心に姿勢を戻すと、発射口は足元から前10・上18 px。
  const c = Math.cos(hull.th), t = Math.sin(hull.th), dx = q.x - hull.x, dy = q.y - hull.y;
  assert.ok(near((dx * c + dy * t) / px, q.face * 10));
  assert.ok(near((dy * c - dx * t + hull.P.hStand - hull.P.hip[1]) / px, 18));
  const { x, y, vx, vy } = q;
  tick(w, {});
  assert.ok(near(q.x, x + vx * px) && near(q.y, y - vy * px));
}

// 地上の R14。弾を受け付けた場合だけ、発射口での運動量の増分が機体の並進・回転と釣り合う。
let fired = 0;
for (const face of [-1, 1]) for (const par of [1, 2, 3]) {
  for (const [vx, vy, om, th] of [[0, 0, 0, 0], [4, 2, -.7, .15], [-7, -5, 1, -.4]]) {
    for (const full of [false, true]) {
      const w = play('l2:3', { enter: false }), s = w.st, m = w.m;
      Object.assign(m, { facing: face, vx, vy, om, th });
      const mass = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
      const e = { x: m.x, y: m.y + m.P.hip[1] - m.P.hStand, w, face, h: 'r14', hum: 'd1', hp: 200, par, gc: [{ k: 0 }, {}] };
      s.gl = 3; s.seed = 7919;
      if (full) s.act = Array.from({ length: 15 }, () => ({ child: 1, hp: 1 }));
      T.L2H.r14(s, w, e);
      const b = s.act.find(o => o.h === 'msl');
      assert.equal(!!b, !full);
      let jx = 0, jy = 0, spin = 0;
      if (b) {
        const x = b.x - m.x, y = b.y - m.y, kg = 12.5, vpf = px * 60;
        // 型1は世界に対して腕が回る。型2・3は胴と共に回る。
        const axis = e.y + 26 * px - m.y, rate = -face * e.arm * Math.PI / 512 * 60;
        const mx = par === 1 ? vx - om * axis - rate * (y - axis) : vx - om * y;
        const my = par === 1 ? vy + rate * x : vy + om * x;
        const ux = b.vx * vpf - mx, uy = -b.vy * vpf - my;
        if (par === 1) assert.ok(near(Math.hypot(ux, uy), 3 * vpf));
        else { // 乱数の種 7919 の初速を機体の軸に戻す。
          assert.ok(near((ux * Math.cos(th) + uy * Math.sin(th)) / vpf, 2 * face));
          assert.ok(near((uy * Math.cos(th) - ux * Math.sin(th)) / vpf, 5 / 16));
        }
        jx = ux * kg; jy = uy * kg;
        spin = x * jy - y * jx;
      }
      assert.ok(near((m.vx - vx) * mass, -jx));
      assert.ok(near((m.vy - vy) * mass, -jy));
      assert.ok(near((m.om - om) * m.P.I, -spin));
      fired++;
    }
  }
}
assert.equal(fired, 36);
console.log('R14 の発射速度・反作用・発射枠の上限を', fired, '条件で確認');

// 銃口を水平に固定して初速を測る。地上と無重力で横は同じ8段階、縦は32・64段階。
for (const [stage, n] of [['l2:3', 32], ['l2:7', 64]]) {
  const w = play(stage, { enter: false }), s = w.st, vx = new Set(), vy = new Set();
  s.seed = 7919;
  for (let i = 0; i < 1024; i++) {
    const face = i % 2 ? 1 : -1;
    T.l2msl(s, w, w.m.x, w.m.y, face, 18, T.MSLPW.r14);
    const e = s.act.pop();
    w.enemies.pop();
    vx.add(e.vx * face);
    vy.add(e.vy * 16);
  }
  assert.deepEqual([...vx].sort((a, b) => a - b), [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5]);
  assert.deepEqual([...vy].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i - 31));
}

// 誘導の残りが 0 の拍まで推進する。燃焼後の1秒は重力だけで動く。
for (const [stage, g] of [['l2:3', 9.8], ['l2:7', 0]]) {
  const w = play(stage, { enter: false }), m = w.m, s = w.st;
  S.setSolids([]);
  assert.equal(S.getG(), g);
  const e = { x: m.x + 100 * px, y: m.y, vx: 0.5, vy: 0, ph: 'home', turn: 0, k: 0, fuel: 0, hp: 1, pw: T.MSLPW.r14 };
  T.L2H.msl(s, w, e);
  assert.equal(e.ph, 'home');
  const { x, y } = e;
  for (let i = 0; i < 60; i++) T.L2H.msl(s, w, e);
  assert.equal(e.ph, 'free');
  assert.ok(e.hp > 0 && near(e.x - x, 30 * px) && near(y - e.y, g / 2));
  assert.ok(near(e.vy * px * 60, g));
}
console.log('発射位置・初速と燃焼後の地上・無重力の軌道を確認');
