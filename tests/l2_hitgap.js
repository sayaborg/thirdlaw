// l2hitgap.py と同じ敵弾。別々の発射でも損傷の間隔を守り、全弾の力積を伝える。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { px } = S.gameUnits('l2');
const powers = [400, 615, 620, 750, 2440, 2450, 3500];
const rows = [
  ['盾', [32, 49, 50, 60, 199, 200, 286]],
  ['味方', [26, 41, 41, 51, 169, 170, 243]],
  ['自機', [26, null, null, 51, null, null, 252]]
];
let trials = 0;
for (const [name, row] of rows) for (const [i, loss] of row.entries()) {
  if (loss == null) continue;
  const gap = loss >= 200 ? 18 : loss >= 50 ? 10 : 1;
  for (const count of [0, 1, 2, 4, 23]) {
    const w = play('l2:1', { enter: false }), m = w.m;
    const shield = name === '盾', ally = name === '味方';
    for (let k = 0; k < 4; k++) S.step(w, { shield }, 1 / 240);
    if (name === '自機') for (const foot of m.feet) foot.st = 'AIR';   // 任務1の保存状態は空中
    const a = { x: m.x + 70 * px, y: m.y, hp: 30000, ally: 1, ar: 4, hb: [[-px, -px, px, px]] };
    w.enemies = ally ? [a] : [];
    const h = ally ? a : shield ? m.wv.sh : m, [ox, oy] = m.P.artCom;
    const pt = shield ? S.frame(m).loc([(18 - ox) * px, (28 - oy) * px]) : [h.x, h.y];
    const initial = h.hp;
    let expected = 0;
    for (let k = 0; k < count; k++) {
      const f = count === 23 ? k : 0;
      w.t = (f + 1) / 60;
      const vx = m.vx, hp = h.hp;
      const hit = S.struck(w, [pt], { vx: -130, vy: 0, pw: [powers[i]], pt: 0, kg: 1, E: 8450 });
      assert.ok(hit === h);
      if (!ally) assert.ok(m.vx < vx);
      const accepted = gap === 1 || (count === 23 ? f % gap === 0 : k === 0);
      const n = accepted ? loss : 0;
      const actual = Math.round((hp - h.hp) / (h === m ? w.dmgJ : 1));
      if (h === m && w.hurtCrit && accepted) {
        // 自機の空中被弾には低確率で倍率が 20/16 から 24/16 に変わる場合がある。
        assert.equal(actual, [31, 61, 303][[26, 51, 252].indexOf(n)]);
      } else assert.equal(actual, n, name + ' ' + powers[i] + ' ' + f);
      expected += actual;
    }
    assert.equal(Math.round((initial - h.hp) / (h === m ? w.dmgJ : 1)), expected);
    trials++;
  }
}
console.log('盾・味方・自機の同時被弾と連続被弾', trials, '条件');

// 同じフレームに盾と胴がそれぞれ被弾する。別の対象の被弾反応は共有しない。
{
  const w = play('l2:1', { enter: false }), m = w.m;
  for (let k = 0; k < 4; k++) S.step(w, { shield: true }, 1 / 240);
  const plate = m.wv.sh, [ox, oy] = m.P.artCom;
  const pt = S.frame(m).loc([(18 - ox) * px, (28 - oy) * px]);
  const hit = (p, power) => S.struck(w, [p], { vx: -130, vy: 0, pw: [power], pt: 0, kg: 1, E: 8450 });
  const hp = m.hp, armor = plate.hp;
  assert.ok(hit(pt, 620) === plate);
  assert.ok(hit([m.x, m.y], 750) === m);
  assert.ok(m.hp < hp);
  const before = m.vx;
  w.t += 9 / 60;
  assert.ok(hit(pt, 400) === plate);
  assert.equal(armor - plate.hp, 50);
  assert.ok(m.vx < before);
  w.t += 1 / 60;
  assert.ok(hit(pt, 400) === plate);
  assert.equal(armor - plate.hp, 82);
}
