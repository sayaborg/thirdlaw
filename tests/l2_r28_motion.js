// 同じ跳躍を原作の時間と面の重力で測り、着地前の軌道・力学的エネルギー・射出時の運動量を照合する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), {play} = require('./world.js'), {kit} = require('../src/vscene.js');
const ref = process.argv[2] && JSON.parse(require('node:fs').readFileSync(process.argv[2]));
const {px, vpf, fps} = S.gameUnits('l2'), T = kit.l2t;
const w = play('l2:1', {enter: false}), s = w.st;
const go = e => T.L2MINE.r28.go(s, w, e);
const make = () => ({h: 'r28', x: 0, y: 0, vx: 0, vy: 0, par: 0, ph: 'walk', t: 60, f: 1});
const eq = (a, b, tol = 1e-7) => assert.ok(Math.abs(a-b) < tol, [a, b].join(' ≠ '));
const g0 = 3/16, floor = [-100, 100, 0, -100], M = S.PSETS.l2hum.M;
const energy = e => ((e.vx ** 2 + e.vy ** 2) * vpf ** 2 / 2 + S.getG() * e.y) * M;
let worst = 0, frames = 0, peakError = 0, impulse = 0;
S.setSolids([floor]);
for (const gravity of [g0 * vpf * fps, 9.8, 4.9]) {
  S.setGravity(gravity);
  const k = Math.sqrt(gravity / (g0 * vpf * fps));
  for (const [h, length] of ref ? ref.drops : [[20,28], [86.25,28], [86.3125,72], [400,72]]) {
    const e = {...make(), y: h*px, ph: 'fall'};
    for (let i = 0; i < 400 && e.ph === 'fall'; i++) go(e);
    assert.equal(e.ph, 'land'); assert.equal(e.t, length);
    eq(e.y, 0); eq(e.vy, 0);
  }
  for (let i = 0; i < 4; i++) {
    const e = make(), [vx, dy] = T.R28.leap[i], r = ref && ref.jumps[i];
    if (r) assert.deepEqual(r.leap, [vx, dy]);
    T.r28Jump(e, i);
    const path = [[0,0]], end = (1 - 2*dy/g0) / k;
    let peak = 0;
    for (let f = 1; f < 450; f++) {
      if (f > 1) go(e);
      if (f <= 10) {
        assert.deepEqual([e.x,e.y,e.vx,e.vy], [0,0,0,0]);
        continue;
      }
      if (e.ph === 'land') {
        eq(f-10, Math.ceil(end - 1e-8));
        eq(e.x/px, vx*k*end);
        eq(e.y, 0); eq(e.vx, 0); eq(e.vy, 0);
        break;
      }
      assert.ok(e.y > 0);
      eq(energy(e), M * (vx ** 2 + (dy-g0/2) ** 2) * (vpf*k) ** 2 / 2, 1e-5);
      path.push([e.x/px, -e.y/px]);
      peak = Math.max(peak, e.y/px);
    }
    assert.equal(e.ph, 'land');
    assert.equal(e.t, i === 3 ? 72 : 28);
    if (r) {
      assert.equal(e.t, r.land);
      // 接触後のめり込みは再現しない。離床後の時刻だけを重力で換算する。
      assert.equal(r.path.findIndex(([, y]) => y !== 0), 10);
      for (let f = 11; f < r.path.length; f++) {
        const t = (f-10)/k, n = Math.floor(t);
        if (t >= end - 1e-8) continue;
        const p = path[n], q = path[n+1] || [e.x/px, 0];
        const u = (t-n) / Math.min(1, end-n);
        const error = Math.hypot(...p.map((v, j) => v + u*(q[j]-v) - r.path[f-1][j]));
        assert.ok(error < (k === 1 ? 1e-7 : .003), [i, f, error].join(' '));
        worst = Math.max(worst, error);
        frames++;
      }
      peakError = Math.max(peakError, Math.abs(peak + Math.min(...r.path.map(p => p[1]))));
      assert.ok(peakError < .024);
    }
  }
}
S.setGravity(9.8);
const g = 9.8 / (fps * vpf), mu = S.PSETS.l2hum.mu;
// 実際の歩き出し、制動、段差の手前での踏み切り。空中では速度を選び直せない。
for (const side of [-1, 1]) {
  const e = make(); e.f = side;
  for (let i = 0; i < 90; i++) {
    const v = e.vx;
    go(e);
    eq(e.vx, side * Math.min(.625, (i+1)*mu[0]*g, Math.max(0, .625-(i-59)*mu[0]*g)));
    assert.ok(Math.abs(v-e.vx) <= mu[0]*g+1e-9);
  }
  const a = make();
  a.y = 120*px; a.vx = side*.45; a.t = 1;
  for (let j = 0; j < 60; j++) { go(a); eq(a.vx, side*.45); eq(a.vy, (j+1)*g); }
}
S.setSolids([floor, [px, 4*px, 9*px, -px]]);
const walker = make();
for (let i = 0; i < 15 && walker.ph === 'walk'; i++) go(walker);
assert.equal(walker.ph, 'prep');
for (let i = 0; i < 9; i++) { go(walker); eq(walker.y, 0); }
go(walker);
assert.ok(walker.y > 0);
S.setSolids([floor, [-10,10,50*px,41*px]]);
const low = make();
T.r28Jump(low, 3);
for (let i = 0; i < 64; i++) { go(low); assert.ok(low.y <= 2*px+1e-8); }
assert.equal(low.ph, 'stand');
S.setSolids([[-10,10,0,-10,0,-1.25,1.25]]);
const slope = make();
for (let i = 0; i < 50; i++) { go(slope); eq(slope.y, slope.x/8); eq(slope.vy, -slope.vx/8); }
assert.ok(slope.x > 0);
S.setSolids([floor]);
for (const vx of [0,.5,4]) {
  const e = {...make(), ph: 'fall', y: .25*px, vx, vy: .6};
  const before = energy(e);
  go(e);
  eq(e.y, 0);
  assert.ok(energy(e) <= before);
  eq(e.vx, Math.max(0, vx - mu[1]*Math.sqrt(.6**2+2*g*.25)));
}
const fast = {...make(), ph: 'fall', y: 2*px, vy: 11};
go(fast);
eq(fast.y, 0); eq(fast.vy, 0); assert.equal(fast.t, 72);
// 的を機体の前に固定。発射後の弾速には、撃つ直前の機体の並進速度が加わる。
if (ref) {
  assert.deepEqual(ref.firing.shots, [34,67,100,133].map(f => [f,0,-19,10,0]));
  assert.deepEqual(ref.firing.path, ref.jumps[3].path);
}
for (const f of [-1, 1]) for (const vy of [-1.2, 0, .8]) {
  const x = s.X(s.camL + s.vw/2), y = s.Y(s.camT + s.vh/2);
  const vx = -.375, e = {...make(), x, y, f, vx, vy, ph: 'air'};
  s.act = [{x: x+80*f*px, y, hp: 200, hb: [[-px,-px,px,px]]}];
  w.shots.length = 0;
  T.allyGun(s, w, e, e, T.AGUN.r28, f);
  assert.equal(w.shots.length, 1);
  const b = w.shots[0];
  eq(b.x, x); eq(b.y, y+19*px);
  eq(b.vx/vpf-vx, 10*f); eq(b.vy/vpf+vy, 0);
  eq((M + b.kg)*vx*vpf, M*e.vx*vpf + b.kg*b.vx);
  eq((M + b.kg)*vy*vpf, M*e.vy*vpf - b.kg*b.vy);
  impulse = Math.abs(M*(e.vx-vx)*vpf);
  assert.ok(impulse > 0);
}
console.log('R28 跳躍 4 組、重力 3 通り、斜面・天井・床・反動', {frames, worst, peakError, impulse});
