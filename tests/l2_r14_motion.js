// 任務 5・6 の R14。原作の速度指令と、物理の機体が実際に動いた量を区別する。
const assert = require('node:assert/strict');
const VS = require('../src/vscene.js'), S = require('../src/sim.js');
const {play, fell} = require('./world.js');
const {r14Speed, r14Aim} = VS.kit.l2t;
const raw = process.argv[2] && JSON.parse(require('fs').readFileSync(process.argv[2]));
let compared = 0;
if (raw) {
  assert.equal(raw.targets.length, 16);
  for (const [dx, dy, seed, frames, ax, ay] of raw.targets) {
    const [duration, x, y] = r14Aim(dx, dy, seed);
    assert.ok(duration === frames && 16 * x === ax && 16 * y === ay, `目標のずれ (${dx}, ${dy})、乱数 ${seed}`);
  }
  assert.deepEqual(raw.motion.map(rows => rows.length), [201, 401]);
  for (const rows of raw.motion) for (let i = 1; i < rows.length; i++) {
    const a = rows[i-1], b = rows[i];
    for (let k = 0; k < 2; k++) assert.equal(16 * r14Speed(a[k] / 16, b[k+2] / 16), b[k]);
    compared++;
  }
}
for (let v = -48; v <= 48; v++) for (let a = -2; a <= 2; a++) {
  assert.equal(16 * r14Speed(v / 16, a / 16), Math.max(-48, Math.min(48, v+a)));
}
console.log('R14 の速度指令 485 条件' + (raw ? '、原作の目標選択 16 回、速度 ' + compared + ' 更新を照合' : ''));
// 重力復帰に伴う機体の作り直しや、外力を伴わない静止を検出する。
const w = play('l2:6'), s = w.st, m = w.m, { px, vpf } = S.gameUnits('l2');
const bodies = new Map();
w.ghost = 1;
const moving = new Set();
let next = 0, samples = 0;
for (let i = 0; i < 5000; i++) {
  const was = !!s.gOn;
  for (let k = 0; k < 4; k++) S.step(w, {mx: i % 900 < 700 ? 1 : 0, aimX: m.x + 10, aimY: m.y}, 1 / 240);
  const before = [];
  for (const e of s.act) if (e.h === 'r14' && e.hp > 0 && e.age > 0) {
    const b = e.w?.m;
    assert.ok(b && Number.isFinite(b.x + b.y + b.vx + b.vy));
    if (!bodies.has(e)) bodies.set(e, b);
    assert.ok(bodies.get(e) === b);
    samples++;
    before.push({e, x:b.x, y:b.y, vx:b.vx, vy:b.vy});
  }
  VS.cam(w); VS.step(w, 1/60);
  m.hp = m.hpMax;
  fell(w, 'r16');
  if (!s.gOn) continue;
  for (const o of before) {
    const b = o.e.w.m;
    assert.ok(bodies.get(o.e) === b && o.e.hum);
    assert.equal(Math.hypot(b.x-o.x, b.y-o.y) / px, 0);
    if (!was) {
      assert.equal(Math.hypot(b.vx-o.vx, b.vy-o.vy) / vpf, 0);
      if (Math.abs(b.vx) > 2 * vpf) moving.add(o.e);
    } else if (moving.has(o.e) && Math.abs(b.vx) > 2 * vpf) next++;
  }
  if (was) break;
}
assert.ok(moving.size > 0 && next === moving.size);
console.log('任務 6 の R14 の機体を ' + samples + ' 回確認。重力復帰時に飛行中 ' + moving.size + ' 機、次のフレームでも飛行中 ' + next + ' 機');
