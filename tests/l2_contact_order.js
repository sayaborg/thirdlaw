// l2shotorder.py と同じ配置。MG の初弾が一更新で 16 px 進む。胴の半幅 12、誘導弾の半幅 8。
// 原作は更新前後の点で当たらない場合を通過させる。開発版では途中の接触を見落とさない。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { px } = S.gameUnits('l2');
const offsets = Array.from({ length: 53 }, (_, i) => i + 32);
for (const n of [35, 51, 66, 67]) offsets.push(n - 1 / 16, n + 1 / 16);
let trials = 0;
for (const name of ['MG-100', 'MG-120']) for (const [d, step] of [[70, 3], [82, 3], [100, 5], [130, 7]]) {
  const offset = (step - 3) * 16, from = 43 + offset, to = from + 16;
  for (const reverse of [false, true]) for (const face of [-1, 1]) {
    const w = play('l2:1', { enter: false }), m = w.m;
    S.setSolids([]);
    const X = u => m.x + face * u * px, Y = v => m.y + (v - 25.2) * px;
    const foe = (h, ar, hp, u, v, a, b) => ({ type: 'l2fly', ext: 1, h, ar, hp, hp0: hp, age: 0, ly: 1, pts: 0,
      hb: S.pxBoxes([a * px, b * px], 1), x: X(u), y: Y(v), vx: 0, vy: 0 });
    const { pw, pt, bd } = S.L2WPN[name];
    for (const distance of offsets) {
      const mx = distance + offset;
      const hull = foe('duel', 35, 5601, d, 20, 12, 19), missile = foe('msl', 8, 1, mx, 23, 8, 8);
      w.enemies = reverse ? [missile, hull] : [hull, missile];
      const b = { x: X(from), y: Y(23), vx: face * 16 * 60 * px, vy: 0, own: 1, pw, pt, wdB: bd, age: step - 2, life: 0.2 };
      w.shots = [b];
      for (let i = 0; i < 4; i++) S.step(w, {}, 1 / 240);
      const intercepted = mx + 8 > from && mx - 8 < Math.min(to, d - 12);
      const body = !intercepted && d - 12 < to;
      assert.equal(missile.hp <= 0, intercepted, name + ' ' + d + ' ' + mx);
      assert.equal(hull.hp < hull.hp0, body);
      assert.equal(w.shots.includes(b), !intercepted && !body);
      const stop = intercepted ? Math.max(from, mx - 8) : body ? d - 12 : to;
      assert.ok(Math.abs(b.x - X(stop)) < 1e-8);
      trials++;
    }
  }
}
console.log('胴と誘導弾の境界・左右・登録順', trials, '条件');
