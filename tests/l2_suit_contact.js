// R25 の胴の接触。押し合いの前後で位置は変えず、力積だけが速度と角速度を変える。
const assert = require('node:assert/strict'), S = require('../src/sim.js');
const base = S.PSETS.l2hum;
function body(x, y, vx, vy, th = 0, om = 0, scale = 1) {
  const P = {...base, M: base.M * scale, I: base.I * scale};
  return {x, y, vx, vy, th, om, P, facing: 1, feet: [], aim: 0};
}
function totals(a, b) {
  const sum = f => f(a, a.P) + f(b, b.P);
  return [
    sum((m, p) => p.M * m.vx), sum((m, p) => p.M * m.vy),
    sum((m, p) => p.M * (m.x * m.vy - m.y * m.vx) + p.I * m.om),
    sum((m, p) => (p.M * (m.vx ** 2 + m.vy ** 2) + p.I * m.om ** 2) / 2)
  ];
}
const close = (x, y) => assert.ok(Math.abs(x-y) < 1e-6, x + ' != ' + y);
let count = 0;
function check(a, b, dt = 0) {
  const before = totals(a, b);
  const pose = () => [a.x, a.y, a.th, b.x, b.y, b.th];
  const start = pose();
  const j = S.suitContact(a, b, dt);
  const after = totals(a, b);
  if (!dt) assert.deepEqual(pose(), start);
  for (let i = 0; i < 3; i++) close(before[i], after[i]);
  assert.ok(j >= 0 && after[3] <= before[3] + 1e-6);
  if (j > 0) count++;
  return j;
}
{
  const a = body(0, 0, 6, 2), b = body(2.3, 0, -3, 2, 0, 0, 2);
  assert.ok(check(a, b) > 0);
  for (const m of [a, b]) {
    close(m.vx, 0); close(m.vy, 2); close(m.om, 0);
  }
  close(check(a, b), 0);
}
for (const [x, vx, vy] of [[4,-2,0], [2.3,2,0], [2.3,0,2]]) {
  assert.equal(check(body(0, 0, 0, 0), body(x, 0, vx, vy)), 0);
}
// 姿勢、回転、質量の異なる斜めの衝突。物体の登録順を入れ替えても同じ結果になる。
for (let i = 0; i < 160; i++) {
  const t = i * Math.PI / 80;
  const a = body(0, 0, 8, -2, Math.cos(t), Math.sin(t) * 3);
  const b = body(2.3, Math.sin(t) * 2, -4, 5, -t, -Math.cos(t) * 2, 1.3);
  b.facing = -1;
  const c = {...a}, d = {...b};
  const dt = i % 2 ? 1/240 : 0;
  close(check(a, b, dt), check(d, c, dt));
  for (const k of ['vx','vy','om']) { close(a[k], c[k]); close(b[k], d[k]); }
}
// 持続する押し合い。1/240 秒ごとに自由飛行と接触後の飛行を積分し、接触面を突き抜けないことを確認。
{
  const dt = 1 / 240, width = base.box[2] - base.box[0];
  const a = body(0, 0, 0, 0), b = body(width, 0, 0, 0);
  for (let i = 0; i < 960; i++) {
    a.vx += 48 * dt; b.vx -= 48 * dt;
    a.x += a.vx * dt; b.x += b.vx * dt;
    assert.ok(S.suitContact(a, b, dt) > 0);
    close(a.vx, 0); close(b.vx, 0);
    close(b.x - a.x, width);
  }
}
// 1 刻みの途中で接触する場合も、衝突前から両機を止めない。
{
  const dt = 1 / 240, width = base.box[2] - base.box[0];
  const a = body(8 * dt, 0, 8, 0), b = body(width, 0, -8, 0);
  assert.ok(S.suitContact(a, b, dt) > 0);
  close(a.x, 4 * dt); close(b.x, width + 4 * dt);
}
assert.ok(count > 200);
console.log('飛行中の機体どうしの接触 ' + count + ' 回。運動量と角運動量を保存し、運動エネルギーの増加なし');
