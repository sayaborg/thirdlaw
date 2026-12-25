// 0.5 G の段差を低い姿勢で越える。motion_matrix.js の l2b0 が段に差しかかる姿勢と速度。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const h = 8 * S.PXM, width = 6;
S.setWorld(S.G0 * .5);
S.setEnemies([]);

function cross(side, distance, hip, angle) {
  const stairs = [[-500, 0, 0, -50, 0], [0, width, h, -50, 0], [width, 500, 2 * h, -50, 0]];
  S.setSolids(side > 0 ? stairs : stairs.map(([a, b, ...rest]) => [-b, -a, ...rest]).reverse());
  const w = S.newWorld(S.PSETS.l2b0), m = w.m;
  Object.assign(m, {x: -side * distance, y: hip - m.P.hip[1], vx: side * 11.7, vy: .65, facing: side, lf: side});
  const footY = .5, footX = m.x - side * (hip - footY) * Math.tan(angle);
  for (const f of m.feet) Object.assign(f, {st: 'AIR', x: footX, y: footY});
  let landed = false;
  for (let i = 0; i < 480; i++) {
    S.step(w, {mx: side, walk: true, aimX: m.x + side * 30, aimY: m.y}, 1 / 240);
    if (m.fallen || !Number.isFinite(m.x + m.y + m.th)) return false;
    if (m.feet.some(f => f.st === 'ST' || f.st === 'RL')) landed = true;
  }
  return landed && side * m.x > width;
}

const failed = [];
let total = 0;
for (const side of [1, -1]) for (const distance of [.1, .25, .5, .75]) {
  for (const hip of [1.75, 1.85, 1.95]) for (const angle of [.30, .36, .42]) {
    total++;
    if (!cross(side, distance, hip, angle)) failed.push({side, distance, hip, angle});
  }
}
assert.equal(failed.length, 0, '段差で失敗 ' + failed.length + '/' + total + ' 最初の条件 ' + JSON.stringify(failed[0]));
console.log('ok  0.5 G の段差で左右とも転倒せず着地', total, '条件');
