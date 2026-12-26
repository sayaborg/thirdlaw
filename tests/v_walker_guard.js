// ヴァルケンの盾持ち（種類 1A）。比較する 2 回のうち片方だけに弾を 1 発置く。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, GM } = require('./world.js');
const px = S.gameUnits('v').px;
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' ≠ ' + y);
function trial(face, th, shot) {
  const w = play('v:0', { enter: false }), m = w.m;
  S.setSolids([]);  // 地形だけを外し、場面 0 の耐久と弾の単位を使う。
  const en = { type: 'walker', x: m.x - face * 14, y: 0, hp: 80, hp0: 80, face };
  w.enemies = [en];
  for (let i = 0; i < 12; i++) S.step(w, {}, GM.DT);
  const body = en.w.m;
  body.th = th;
  if (shot) w.shots.push(shot);
  S.step(w, {}, GM.DT);
  assert.equal(body.facing, face);
  return { body, hp: en.hp, left: w.shots.length };
}
let n = 0;
for (const f of [-1, 1]) for (const th of [-0.6, 0, 0.6]) {
  const ref = trial(f, th).body, a = S.frame(ref);
  const mass = ref.P.M - ref.P.mFoot * ref.feet.filter(t => t.mass).length;
  for (const y of [-25, -11, 3]) for (const [opt, J] of [
    [{ p: 1400 }, 1400], [{ kg: 2 }, 100], [{ p: 0 }, 0], [{ light: 1 }, 0], [{ punch: 1 }, S.VWPN.puImp]
  ]) {
    const [x0, y0] = a.loc([20 * px, y * px]), vx = -40 * f, vy = 30;
    const q = { own: 1, x: x0 - vx * GM.DT, y: y0 - vy * GM.DT, vx, vy, life: 1, wd: 18, box: null, ...opt };
    const { body, hp, left } = trial(f, th, q);
    assert.equal(hp, 80);
    assert.equal(left, 0);
    assert.equal(q.hit, 1);
    const jx = J * vx / 50, jy = J * vy / 50;
    close((body.vx - ref.vx) * mass, jx);
    close((body.vy - ref.vy) * mass, jy);
    close((body.om - ref.om) * ref.P.I, (x0 - ref.x) * jy - (y0 - ref.y) * jx);
    n++;
  }
  // 盾の上・下・外を抜ける弾と胴体への直撃。
  for (const [u, v] of [[20, 8], [20, -30], [28, -10], [0, 0]]) {
    const [x, y] = a.loc([u * px, v * px]);
    const t = trial(f, th, { own: 1, x, y, vx: 0, vy: 0, life: 1, wd: 18, box: null });
    // 脚に届いたときは盾で防がず、通常の命中になる。
    const hit = S.bodyHit(ref, ref.P, x, y);
    assert.equal(t.left, hit ? 0 : 1);
    assert.equal(t.hp < 80, hit);
  }
}
console.log('ok 盾持ちの被弾位置・運動量・回転 ' + n + ' 条件、盾の範囲外と胴体の判定');

// 原作の基準点は立った時に足裏から 24 px。原作の下向きの座標を重心基準に直す。
for (const f of [-1, 1]) {
  const ref = trial(f, 0).body, a = S.frame(ref);
  const foot = ref.P.hStand - ref.P.hip[1];
  const hit = (u, v) => {
    const [x, y] = a.loc([u * px, (24 - v) * px - foot]);
    return trial(f, 0, { own: 1, x, y, vx: 0, vy: 0, life: 1, wd: 18, box: null });
  };
  let blocked = 0;
  for (let y = -24; y <= 16; y++) {
    const r = hit(20, y);
    const shield = !r.left && r.hp === 80;
    assert.equal(shield, y >= -19 && y <= 12);
    if (shield) blocked++;
  }
  assert.equal(blocked, 32);
  assert.equal(hit(0, 0).hp, 62);
  assert.equal(hit(-20, 0).left, 1);
}
// 同じ機体を自分で操縦するときも、盾を構えた側だけで受ける。
for (const face of [-1, 1]) for (const up of [true, false]) {
  const w = play('t:flat', { mech: 'walker' }), m = w.m;
  m.shield = up; m.facing = face; m.th = face * 0.3;
  const x = S.frame(m).loc([20 * px, -11 * px]), h = m.hp;
  const q = { vx: -face * 10, vy: 0, dmg: 18, p: 100 };
  const target = S.struck(w, [x], q);
  assert.equal(!!target, up);
  assert.equal(!!q.kept, up);
  assert.equal(m.hp, h);
}
console.log('ok 左右とも前 20 px で盾の縦幅 32 px、胴への直撃は損傷 18。自機も構えた板で受ける');
// ASR-15 と同じ速さで、1/240 秒の間に板の両側を通る弾。
for (const f of [-1, 1]) for (const th of [-0.35, 0, 0.35]) {
  const ref = trial(f, th).body, a = S.frame(ref);
  const [x, y] = a.loc([29 * px, -10 * px]);
  const speed = S.L2WPN['ASR-15'].v * S.L2_PX * 60;
  const q = { own: 1, x, y, vx: -f * a.c * speed, vy: -f * a.s * speed, life: 1, dmg: 18, p: 1400, box: null };
  const t = trial(f, th, q);
  assert.equal(t.hp, 80);
  assert.equal(t.left, 0);
  assert.equal(q.hit, 1);
  const mass = ref.P.M - ref.P.mFoot * ref.feet.filter(t => t.mass).length;
  close((t.body.vx - ref.vx) * mass, -f * a.c * 1400);
  close((t.body.vy - ref.vy) * mass, -f * a.s * 1400);
  close((t.body.om - ref.om) * ref.P.I, -f * 10 * px * 1400);
}
console.log('ok 高速弾が 1 回の物理更新で板を通り越すときも、最初に当たる板が衝撃を受ける');
