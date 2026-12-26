// 描画に使う肘から銃口までの距離（原作の武器画像の px）と、弾・反動が生じる位置を照合する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const px = S.gameUnits('l2').px;
const close = (a, b, name) => assert.ok(Math.abs(a - b) < 1e-7, name + ' ' + a + ' ≠ ' + b);
// l2gunpose.py で測った原作の基準点からの距離。任務 6、7 は開始時に無重力。
for (const [weapon, forward, ground, space] of [
  ['MG-100', 27, 23, 28], ['MG-120', 27, 23, 28], ['ASR-15', 30, 24, 29], ['PR-AT2', 30, 24, 29]
]) {
  for (const mission of [1, 3, 6, 7]) {
    const w = play('l2:' + mission, { enter: false }), m = w.m;
    m.wv = S.l2Arms([weapon]);
    for (const f of [-1, 1]) {
      Object.assign(m, { facing: f, aim: f > 0 ? 0 : Math.PI, shield: false, th: 0, rc: 0 });
      const { muz } = S.frame(m);
      close((muz[0] - m.x) * f / px, forward, weapon + ' 前');
      close((muz[1] - S.origY(m)) / px, mission < 6 ? ground : space, weapon + ' 上 任務' + mission);
    }
    if (mission === 6) {
      // 要塞内で重力が戻っても、機体や銃を瞬間移動させない。
      const before = S.frame(m), y = m.y;
      S.setGravity(S.G0);
      const after = S.frame(m);
      close(m.y, y, '重心');
      for (const key of ['sho', 'elb', 'muz']) assert.deepEqual(after[key], before[key]);
      close((after.muz[1] - S.origY(m)) / px, ground, weapon + ' 要塞内');
    }
  }
}
console.log('銃口と原作の基準点の距離を 4 種・左右・4 任務と要塞内で確認');

let n = 0;
for (const [weapon, forward, up] of [
  ['MG-100', 31, 4], ['MG-120', 31, 4], ['ASR-15', 34, 5], ['PR-AT2', 34, 5],
  ['GG-5714', 36, 5], ['GL-3B', 51, 12], ['A101-BZ', 50, 14], ['L-10000', 32, 4]
]) {
  const w = play('l2:1', {enter: false}), m = w.m;
  m.wv = S.l2Arms([weapon]);
  for (const f of [-1, 1]) for (const angle of [-0.7, 0, 0.85]) for (const shield of [false, true]) {
    Object.assign(m, { facing: f, aim: f > 0 ? angle : Math.PI - angle, shield, th: 0.15, rc: 0.26 });
    const { elb, muz } = S.frame(m), back = shield ? 14 : 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    close((muz[0] - elb[0]) / px, f * (c * forward - s * up - back), weapon + ' 横');
    close((muz[1] - elb[1]) / px, s * forward + c * up, weapon + ' 縦');
    n++;
  }
}
console.log('左右・上下・盾・反動を含む銃口位置', n, '条件');
for (const weapon of ['MG-100', 'MG-120', 'ASR-15', 'PR-AT2']) {
  const w = play('l2:1', {enter: false}), m = w.m;
  m.wv = S.l2Arms([weapon]);
  const muzzle = S.frame(m).muz;
  tick(w, {fire: true, aimX: m.x + 20, aimY: muzzle[1]});
  const bullet = w.shots.find(q => q.own);
  assert.ok(bullet, weapon);
  close(bullet.age, 0, weapon + ' 発射の拍');
  close(bullet.x, muzzle[0], weapon + ' 初期位置 横');
  close(bullet.y, muzzle[1], weapon + ' 初期位置 縦');
  close(bullet.life * 60, S.L2WPN[weapon].life, weapon + ' 初期寿命');
  tick(w, {});
  close(bullet.age, 1, weapon + ' 移動開始');
  close(bullet.x - bullet.vx * (bullet.age - bullet.releaseF) / 60, muzzle[0], weapon + ' 発射位置 横');
  close(bullet.y - bullet.vy * (bullet.age - bullet.releaseF) / 60, muzzle[1], weapon + ' 発射位置 縦');
}
console.log('4 種の弾を銃口から発射');
// ASR-15 は 1/240 秒に 16 px 進む。両端が胴の外でも、途中で横切れば運動量を渡す。
for (const f of [-1, 1]) for (const angle of [-0.5, 0, 0.35]) {
  const w = play('l2:1', {enter: false}), m = w.m;
  Object.assign(m, {facing: f, th: angle, shield: false});
  const loc = S.frame(m).loc, start = loc([8 * px, 4 * px]), end = loc([-8 * px, 4 * px]);
  const shot = {vx: (end[0] - start[0]) * 240, vy: (end[1] - start[1]) * 240, pw: [4000], p: 612.5};
  const vx = m.vx, vy = m.vy, hp = m.hp;
  const target = S.struck(w, [end], shot, start);
  const mass = m.P.M - m.P.mFoot * m.feet.filter(q => q.mass).length;
  assert.ok(target === m && m.hp < hp, '胴体への直撃');
  close(Math.hypot(m.vx - vx, m.vy - vy) * mass, shot.p, '胴体で受けた力積');
  assert.ok(!S.struck(w, [loc([-8 * px, 30 * px])], shot, loc([8 * px, 30 * px])), '頭上を通過');
}
console.log('高速弾による胴体の直撃と頭上の通過を 6 姿勢で確認');

// PR-AT2 は銃口基準で 24 px/f。発射までの機体の移動量と、発射後に引き継ぐ速度を別に測る。
for (const seed of [0, 1]) for (const k of [1, 2, 4, 8]) for (const vx of [-1, 0, 1]) {
  const w = play('l2:1', {enter: false}), m = w.m;
  w.firing = { seed }; // 0 は散布角 0 の対照、1 は斜めに飛ぶ。
  m.wv = S.l2Arms(['PR-AT2']);
  m.vx = vx * px * 60;
  const [x, y] = S.frame(m).muz;
  const advance = fire => {
    for (let i = 0; i < k; i++) S.step(w, { fire, aimX: m.x + 20, aimY: y }, 1 / (60 * k));
  };
  advance(true);
  const b = w.shots.find(t => t.own);
  close(b.age, 0, '発射の拍');
  close((b.x - x) / px, vx, '機体と一緒に移動する銃口');
  const [x0, y0] = [b.x, b.y];
  advance(false);
  close(b.age, 1, '飛行時間');
  const dx = (b.x - x0) / px, dy = (b.y - y0) / px;
  close(Math.hypot(dx - vx, dy), 24, '発射口に対する弾の速さ');
  if (!seed) close(dx, 24 + vx, '水平弾は機体の速度を引き継ぐ');
  else assert.ok(Math.abs(dy) > 0.1 && dx < 24 + vx);
}
console.log('PR-AT2 の発射・移動・速度の合成を 24 条件で確認');

// 正面固定は銃の軸を水平にする。固定・解除とも武器の旋回速度を守る。
for (const weapon of ['MG-100', 'MG-120', 'ASR-15', 'PR-AT2']) for (const face of [-1, 1]) {
  const w = play('l2:1', { enter: false }), m = w.m;
  m.wv = S.l2Arms([weapon]);
  m.facing = face;
  m.aim = face > 0 ? Math.PI / 4 : 3 * Math.PI / 4;
  const step = lockPressed => S.step(w, { lockPressed, aimX: m.x + face * 15, aimY: m.y + 30 }, 1 / 240);
  step(true);
  assert.ok(m.aimLock && Math.sin(m.aim) > 0 && Math.sin(m.aim) < Math.SQRT1_2);
  for (let i = 1; i < 160; i++) step(false);
  close(Math.sin(m.aim), 0, weapon + ' 固定中は水平');
  close(Math.cos(m.aim), face, weapon + ' 前方を向く');
  step(true);
  assert.ok(!m.aimLock && Math.sin(m.aim) > 0 && Math.sin(m.aim) < Math.SQRT1_2);
}
console.log('正面固定の切り替えと旋回を 4 種・左右で確認');
