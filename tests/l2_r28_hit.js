// l2_r28impact.py と同じ位置・飛行時間・弾速で、損傷と衝突直後の運動量を比べる。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), {play} = require('./world.js'), {kit} = require('../src/vscene.js');
const ref = process.argv[2] && JSON.parse(require('node:fs').readFileSync(process.argv[2]));
const {px, vpf, fps} = S.gameUnits('l2'), T = kit.l2t, M = S.PSETS.l2hum.M;
const w = play('l2:1', {enter:false}), s = w.st;
function setup(vy, vx=.5) {
  w.enemies.length = w.shots.length = s.mine.length = 0;
  const e = T.L2MK(s, w, [500, 500, 0, 30000, 0, 0, 0, 'r28', 0, 0, 0, 4]);
  return Object.assign(e, {vx, vy, ph: 'air', f: 1});
}
function shot(e, a) {
  T.l2shot(w, '06039114', e.x, e.y + 20*px, a);
  return w.shots.pop();
}
const close = (a, b) => assert.ok(Math.abs(a-b) < 1e-7, a+' ≠ '+b);
const rounds = [[-64,0,23], [63,6,11], [-64,0,8], [-55,-32,74], [38,-52,68], [-53,-36,65]];
if (ref) assert.deepEqual(rounds, ref.rounds);
const gravity = 9.8;
S.setGravity(gravity);
S.setSolids([]);
let checked = 0, maxChange = 0;
for (const vy of [-1.75, 1.75]) for (const n of [0, 1, 2, 4, 6]) {
  const e = setup(vy);
  const v0 = [e.vx*vpf, -e.vy*vpf];
  close(S.velOf(w,e)[1], v0[1]);
  for (const [dx, dy, age] of rounds.slice(0, n)) {
    const b = shot(e, Math.atan2(-dy, dx));
    // 原作の 1/16 px 単位の速度を使う。弾の質量は銃口で決まる。
    Object.assign(b, {vx: dx*vpf/16, vy: -dy*vpf/16, age});
    const v = [e.vx*vpf, -e.vy*vpf], u = [b.vx, b.vy];
    assert.ok(S.struck(w, [[b.x, b.y]], b) === e);
    const after = [e.vx*vpf, -e.vy*vpf];
    for (const i of [0, 1]) {
      close(M*v[i] + b.kg*u[i], (M+b.kg)*after[i]);
      const lost = (M*v[i]**2 + b.kg*u[i]**2 - (M+b.kg)*after[i]**2)/2;
      close(lost, (v[i]-u[i])**2 / (2/M + 2/b.kg));
    }
    checked++;
  }
  assert.equal(30000-e.hp, 6*n);
  if (ref) {
    const group = ref.cases.filter(c => c.vy === vy);
    const row = group.find(c => c.count === n);
    assert.equal(30000-e.hp, row.loss);
    assert.deepEqual(row.path, group.find(c => !c.count).path);
  }
  const vx = e.vx, down = e.vy, x = e.x, y = e.y;
  maxChange = Math.max(maxChange, Math.hypot(vx-.5, down-vy));
  for (let f = 1; f <= 6; f++) {
    T.L2MINE.r28.go(s, w, e);
    close((e.x-x)/px, f*vx);
    close((y-e.y)/px, f*down + gravity*f*f/(2*vpf*fps));
  }
}
// 同じ速さで動く弾が触れても力積はゼロ。
{
  const e = setup(.25), b = shot(e, 0);
  b.vx = e.vx*vpf; b.vy = -e.vy*vpf;
  assert.ok(S.struck(w, [[b.x, b.y]], b) === e);
  close(e.vx,.5); close(e.vy,.25);
}
// 下から被弾して浮き上がった直後は、その足に地面の力が働かない。
{
  const e = setup(0, 0);
  e.ph = 'stand'; e.t = 60;
  const y = e.y, b = shot(e, Math.PI/2);
  S.setSolids([[e.x-10, e.x+10, y, y-10]]);
  assert.ok(S.struck(w, [[b.x, b.y]], b) === e);
  const vy = e.vy;
  T.L2MINE.r28.go(s, w, e);
  assert.ok(e.y > y);
  close(e.vy, vy + gravity/(vpf*fps));
}
console.log('R28 上昇・降下時の損傷と力積、接地中の離床', {checked, maxChange});
