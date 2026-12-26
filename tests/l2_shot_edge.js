// l2gunedge.py の測定値。倍率、画面の中心から弾を残す限界までの距離（左右・上下、px）。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { px } = S.gameUnits('l2');
const limits = [
  [1, 313, 146.625, 107.4375], [1, 317, 144.6875, 106.0625], [1, 321, 143.5, 105.25],
  [1, 324, 142.25, 104.375], [1, 327, 140.9375, 103.4375], [1, 330, 139.6875, 102.5625],
  [1, 333, 138.4375, 101.6875],
  [6, 330, 139.6875, 102.5625], [6, 341, 136, 100], [6, 351, 132.1875, 97.3125],
  [6, 356, 131, 96.5], [6, 361, 129.0625, 95.125], [6, 366, 127.875, 94.3125],
  [6, 371, 125.9375, 92.9375], [6, 378, 124.0625, 91.625], [6, 384, 122.1875, 90.3125],
];
let trials = 0, wrong = 0;
for (const [mission, z, h, v] of limits) {
  const w = play('l2:' + mission, { enter: false }), s = w.st;
  s.z = z; s.k = 256 / z; s.vw = 320 * s.k; s.vh = 224 * s.k;
  const cx = s.X(s.camL + s.vw / 2), cy = s.Y(s.camT + s.vh / 2);
  for (const sign of [-1, 1]) for (const d of [-1 / 16, 0, 1 / 16]) {
    for (const [dx, dy] of [[sign * (h + d), 0], [0, sign * (v + d)]]) {
      const b = { x: cx + px * dx, y: cy + px * dy, rim: 16 };
      if (S.shotGone(w, b) !== (d > 0)) wrong++;
      trials++;
    }
  }
}
console.log('画面の四辺とその内外', trials, '条件、不一致', wrong);
assert.equal(wrong, 0);
