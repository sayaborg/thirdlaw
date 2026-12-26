// レイノス2 の誘導弾。直撃は弾の質量×速度、爆発中は直撃を繰り返さない。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px, vpf } = S.gameUnits('l2');
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-7, v + ' ≠ ' + expected);

function impact(plate, pw, face, vx, vy) {
  const gear = S.l2Start();
  gear[S.L2AT.sh] = plate;
  const w = play('l2:1', { enter: false, gear: { l2: gear } }), m = w.m;
  tick(w, { shield: true });
  m.facing = face;
  const p = m.P, hp = m.hp, sh = m.wv.sh;
  const [x, y] = S.frame(m).loc([(18 - p.artCom[0]) * px, (25 - p.artCom[1]) * px]);
  // 接触後の制動・誘導で、接触時の運動量が変わらないことも調べる。
  const ph = Math.abs(vx) === 1 ? 'push' : Math.abs(vx) === 3 ? 'home' : 'line';
  const e = { h: 'msl', ph, turn: 18, k: 0, fuel: 480, hp: 1, pw, x: x - vx * px, y: y + vy * px, vx, vy };
  const mass = p.M - p.mFoot * m.feet.filter(f => f.mass).length;
  const before = [m.vx, m.vy, m.om, sh.hp];
  T.L2H.msl(w.st, w, e);
  assert.equal(e.ph, 'blast');
  assert.equal(m.hp, hp);
  const after = [m.vx, m.vy, m.om];
  const damage = before[3] - sh.hp;
  for (let k = e.t; k > 0; k--) T.L2H.msl(w.st, w, e);
  assert.deepEqual([m.vx, m.vy, m.om], after);
  return { damage, jx: (m.vx - before[0]) * mass, jy: (m.vy - before[1]) * mass,
    spin: (m.om - before[2]) * p.I, x: x - m.x, y: y - m.y };
}

let n = 0;
for (const name of ['SHIELD', 'SHIELD_2', 'SHIELD_3']) for (const face of [-1, 1])
  for (const pw of Object.values(T.MSLPW)) for (const [speed, vy] of [[0, 0], [1, -1], [3, 0], [4, 2]]) {
    const vx = -speed * face;
    const hit = impact(name, pw, face, vx, vy);
    const kg = [12.5, 18.75, 50][pw[4] || 0];
    const jx = kg * vx * vpf, jy = -kg * vy * vpf;
    close(hit.jx, jx);
    close(hit.jy, jy);
    close(hit.spin, hit.x * jy - hit.y * jx);
    if (name === 'SHIELD' && pw === T.MSLPW.big) assert.equal(hit.damage, 42);
    n++;
  }
console.log('ok 誘導弾の直撃による移動と回転、爆発中の力積 ' + n + ' 条件');

// 自機の副武器を発射し、実際にできた弾を機体の胴で受ける。発射直後の低速でも力積が発散しない。
function intercept(shot) {
  const w = play('l2:1', { enter: false });
  S.setSolids([]);
  const foe = { type: 'suit', x: w.m.x + 10, y: 0, hp: 1000000, hp0: 1000000 };
  w.enemies = [foe];
  const step = () => S.step(w, {}, 1 / 240);
  step();
  const b = foe.w.m;
  if (shot) {
    Object.assign(shot, { x: b.x, y: b.y, box: null });
    w.shots.push(shot);
  }
  step();
  return b;
}
const ref = intercept(null);
const mass = ref.P.M - ref.P.mFoot * ref.feet.filter(f => f.mass).length;
let count = 0;
for (const [name, q] of Object.entries(S.L2WPN)) {
  if (q.k !== 'ms') continue;
  const w = play('l2:1', { enter: false });
  w.m.wv = S.l2Arms(['MG-120', name]);
  tick(w, { subs: [1] });
  const volley = w.shots.filter(s => s.own && s.pm);
  assert.equal(volley.length, q.n, name);
  const shot = volley[0], body = intercept(shot);
  assert.equal(shot.hit, 1, name);
  assert.ok(shot.kg > 0 && shot.kg * q.mag <= q.kg, name);
  close((body.vx - ref.vx) * mass, shot.vx * shot.kg);
  close((body.vy - ref.vy) * mass, shot.vy * shot.kg);
  if (name === 'MSL.45-A') close(Math.hypot(shot.vx - shot.base[0], shot.vy - shot.base[1]) * shot.kg, 7.5);
  count++;
}
assert.equal(count, 8);
console.log('ok 自機の誘導弾 8 種。発射直後の直撃で質量と速度に応じた力積を伝える');
// l2shieldmsl.py l2_run_m1_4500 体 - の空中直撃。爆発が重なる 4 フレームを区切って測る。
{
  const w = play('l2:1', { enter: false }), m = w.m;
  tick(w, {});
  for (const foot of m.feet) foot.st = 'AIR';
  const e = { h: 'msl', ph: 'line', hp: 1, pw: T.MSLPW.big, x: m.x + px, y: m.y, vx: -1, vy: 0 };
  const hp = m.hp;
  for (const expected of [35, 36, 37, 38, 39]) {
    T.L2H.msl(w.st, w, e);
    close((hp - m.hp) / w.dmgJ, expected);
  }
}
console.log('ok 空中での直撃 35 と、爆発の重なる 4 フレームで合計 39');

// 発射器が弾に与えた力積を、胴が同じ作用点で逆向きに受ける。足先の独立した質量は除く。
let launches = 0;
for (const [name, q] of Object.entries(S.L2WPN)) {
  if (q.k !== 'ms') continue;
  for (const face of [-1, 1]) for (const [vx, vy, om, th] of [[0, 0, 0, 0], [10, -7, 0, -.4], [-14, 6, 2, .6]]) {
    const w = play('l2:7', { enter: false }), m = w.m;
    Object.assign(m, { vx, vy, om, th, facing: face, wv: S.l2Arms(['MG-120', name]) });
    const shoot = press => S.KITS.l2.shoot({ w, m, dt: 1 / 240, fr: S.frame(m), HALF_F: 1 / 120 }, name, true, press);
    const body = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
    shoot(true);
    assert.equal(w.shots.length, q.n);
    let jx = 0, jy = 0, spin = 0;
    for (const b of w.shots) {
      const x = b.x - m.x, y = b.y - m.y;
      close(b.base[0], vx - om * y);
      close(b.base[1], vy + om * x);
      const dx = b.kg * (b.vx - b.base[0]), dy = b.kg * (b.vy - b.base[1]);
      close(Math.hypot(dx, dy), b.kg * q.v * vpf);
      jx += dx; jy += dy; spin += x * dy - y * dx;
    }
    close((m.vx - vx) * body, -jx);
    close((m.vy - vy) * body, -jy);
    close((m.om - om) * m.P.I, -spin);
    const after = [m.vx, m.vy, m.om];
    shoot(q.cd > 0); // 冷却中に再入力。待ち時間のない MSL.100-S は押し続け、再入力しない。
    assert.equal(w.shots.length, q.n);
    assert.deepEqual([m.vx, m.vy, m.om], after);
    launches++;
  }
}
assert.equal(launches, 48);
console.log('ok 発射時の力積と角運動量、同時射出、連射制限を ' + launches + ' 条件で確認');

// 射出から点火まで。発射口の運動を引き継ぎ、自由落下して得た速度は点火後も残す。
let coasts = 0;
for (const [stage, g] of [['l2:1', 9.8], ['l2:7', 0]]) {
  for (const [name, q] of Object.entries(S.L2WPN)) {
    if (q.k !== 'ms') continue;
    for (const dt of [1 / 120, 1 / 240]) {
      const w = play(stage, { enter: false }), m = w.m;
      S.setSolids([]);
      w.enemies = [];
      Object.assign(m, { vx: g ? 0 : 4 * vpf, vy: 0, th: 0, om: 0, facing: 1, wv: S.l2Arms(['MG-120', name]) });
      S.KITS.l2.shoot({ w, m, dt, fr: S.frame(m), HALF_F: 1 / 120 }, name, true, true);
      const b = w.shots[0], { x, y, vx, vy, h } = b, t = q.accAt / 60;
      for (let i = 0; i < Math.round(t / dt); i++) S.step(w, {}, dt);
      assert.ok(w.shots.includes(b));
      close(b.x, x + vx * t);
      close(b.y, y + vy * t - g * t * t / 2);
      close(b.vx, vx);
      close(b.vy, vy - g * t);
      close(b.h, h);
      S.step(w, {}, dt);
      const dv = q.acc * 3600 * px * dt;
      close(b.vx, vx + Math.cos(h) * dv);
      close(b.vy, vy - g * t + Math.sin(h) * dv);
      coasts++;
    }
  }
}
assert.equal(coasts, 32);
console.log('ok 誘導弾の点火前の飛行と点火時の速度を地上・無重力の ' + coasts + ' 条件で確認');
