// 任務 6 の飛行と重力復帰。R16 を除き、横入力の周期と乱数を変える。
// 外形の矩形の重なりと、機体の位置がほぼ重なる場合を区別する。比較元は l2sortie.py。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const {play, fell} = require('./world.js');
const {px} = S.gameUnits('l2');
for (let seed = 0; seed < 8; seed++) {
  const w = play('l2:6'), s = w.st, m = w.m;
  w.ghost = 1;
  s.seed += seed * 7919;
  const period = 900 + seed % 3 * 80, hold = 700 + seed % 2 * 100;
  let overlap = 0, deep = 0, buried = 0, far = 0;
  for (let i = 0; i < 5200 && !s.gOn; i++) {
    const input = {mx: i % period < hold ? 1 : 0, aimX: m.x + 10, aimY: m.y};
    for (let k = 0; k < 4; k++) S.step(w, input, 1/240);
    VS.cam(w); VS.step(w, 1/60);
    m.hp = m.hpMax;
    fell(w, 'r16');
    for (const [j, a] of s.allies.entries()) {
      const body = a.w?.m;
      if (!body) continue;
      far = Math.max(far, Math.abs(a.x - m.x) / px);
      if (S.solidAt(body.x, body.y) || [1,39].some(h => S.solidAt(a.x, a.y + h * px))) buried++;
      for (let k = 0; k < j; k++) {
        const b = s.allies[k], dx = Math.abs(a.x - b.x) / px, dy = Math.abs(a.y - b.y) / px;
        if (dx < 16 && dy < 38) overlap++;
        if (Math.hypot(dx, dy) < 6) deep++;
      }
    }
  }
  console.log(seed, '最大横距離', Math.round(far), 'px、地形内', buried, '回、矩形の重なり', overlap, '回、足元が 6 px 未満', deep, '回');
  assert.ok(s.gOn && s.allies.length === 3);
  assert.equal(deep, 0);
  assert.equal(buried, 0);
}
