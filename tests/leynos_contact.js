// レイノスの接触判定。node tests/leynos_contact.js
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const LS = require('../src/leynos.js');
const { play, put, frame, sow } = require('./world.js');

// 第5面。$4298 が $4DDA に渡す箱は 21 番。自機の原作基準点から判定する。
// 境界の確認では重力や入力で自機が動かないように、面だけを 1 フレーム進める。
for (const [dx, dy, expected] of [
  [0, 0, true], [-32, 0, true], [32, 0, true], [0, -32, true], [0, 16, true],
  [-33, 0, false], [33, 0, false], [0, -33, false], [0, 17, false],
]) {
  const w = play('l:5', { enter: false });
  const { m, st: s } = w;
  const ally = s.wait;
  for (const foot of m.feet) foot.st = 'AIR';   // 地面から離し、基準点を指定した位置に固定
  const y = ally.y + ally.cy - dy * LS.PX;
  put(w, ally.x + dx * LS.PX, y + (m.y - S.origY(m)));
  LS.step(w, 1 / 60);
  assert.equal(!!s.met, expected, `合流の相対位置 (${dx}, ${dy})`);
}
console.log('ok  第5面の合流範囲（中心・四辺・1 px 外側）');

// 第6面前半。甲板の側面で機体が止まっても、最初の接地で浮遊から跳躍に移る。
const w = play('l:6a', { enter: false });
sow(w, 7919);
let enemy, born, touchedWall = false, overDeck = false, landed, deckY, firstJump, height;
for (let f = 0; f < 4000; f++) {
  w.m.hp = w.m.hpMax;
  frame(w, {});
  if (!enemy) {
    enemy = w.enemies.find(e => e.type === 'lyhop');
    born = f;
  }
  if (!enemy?.w) continue;
  enemy.hp = enemy.hp0;
  const body = enemy.w.m;
  touchedWall ||= body.rub;
  // 目標軌道が甲板に達しても、実際に着地するまでは浮遊を続ける。
  const deck = S.groundAt(body.x, body.y, body.ign);
  if (touchedWall && enemy.plan?.y <= deck && !S.planted(body) && enemy.x > w.m.x) {
    overDeck = true;
    assert.equal(enemy.ph, 0);
    assert.equal(enemy.pd, -1, '甲板に降りる手前で進路を反転しない');
  }
  if (landed == null) {
    if (!S.planted(body)) continue;
    assert.ok(touchedWall && f - born < 600, '浮遊時間が切れる前に壁を越えて接地');
    landed = f;
    deckY = deck;
  } else if (f === landed + 1) {
    assert.equal(enemy.ph, 1, '接地したら跳躍へ');
    assert.ok(enemy.x > w.m.x && body.vx < 0);
  } else if (f === landed + 2) {
    assert.ok(enemy.pad.mx < 0 && enemy.pad.jump, '自機へ向かってそのまま跳ぶ');
  } else if (enemy.n === 3 && firstJump == null) {
    assert.ok(f - born < 180, '出現から180フレーム以内に離陸');
    assert.ok(body.vx / (60 * LS.PX) < -1.3, '跳躍中も左向きの速度を保つ（原作は毎フレーム1.5 px）');
    firstJump = f;
    height = body.y;
  } else if (firstJump != null) {
    if (body.vy <= 0) break;
    height = Math.max(height, body.y);
  }
}
assert.ok(overDeck && firstJump, '甲板を越えてから着地して跳ぶ敵を確認');
const rise = (height - deckY - (enemy.w.m.P.hStand - enemy.w.m.P.hip[1])) / LS.PX;
assert.ok(rise > 20 && rise < 30, '原作の高さ25 pxに近い跳躍を保つ');
console.log('ok  第6面前半の敵が甲板で離陸、出現から', firstJump - born, 'f、高さ', rise.toFixed(1), 'px');
