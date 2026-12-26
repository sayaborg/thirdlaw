// 原作の任務 7。最初の突進の開始時だけ位置・速度・揺れの位相を合わせる。
// l2qzcharge.py の出力を渡せば全 110 フレームの座標を比較する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play, frame: tick } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px } = S.gameUnits('l2');
const ref = process.argv[2] ? JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8')) : {
  phase: 637, vy: -1.375, zoom: 320, cx: 0, cy: -38.25,
  positions: { 0: [600, -9.875], 1: [599.8125, -11], 16: [574.5, -0.5625], 35: [481.875, 0.0625],
    50: [360.9375, -2.875], 51: [351.4375, -1.0625], 67: [199.4375, 8.5], 68: [189.9375, 7.125],
    72: [151.9375, -0.0625], 88: [-0.0625, 6.875], 109: [-199.5625, -5.625] }
};
function start() {
  const w = play('l2:7', { enter: false }), s = w.st, m = w.m;
  w.ghost = 1;
  tick(w, {});
  const c = s.qzp[0], x0 = m.x, y0 = S.origY(m), hip = m.y;
  c.x = x0 + ref.positions[0][0] * px;
  c.y = y0 - ref.positions[0][1] * px;
  c.ph = 'charge'; c.wp = ref.phase; c.vx = c.chaseVy = 0; c.vy = ref.vy;
  function setView([mx, my, cx, cy, zoom]) {
    m.x = x0 + mx * px; m.y = hip - my * px;
    s.z = zoom; s.k = 256 / s.z;
    s.vw = 320 * s.k; s.vh = 224 * s.k;
    s.camL = s.mx(x0) + cx - s.vw / 2;
    s.camT = s.my(y0) + cy - s.vh / 2;
  }
  setView([0, 0, ref.cx, ref.cy, ref.zoom]);
  return { w, s, c, x0, y0, setView };
}
const { w, s, c, x0, y0 } = start();
let matched = 0, vx = c.vx, vy = c.vy, stopped;
if (Array.isArray(ref.positions)) assert.equal(ref.positions.length, 110);
for (let f = 0; f <= 231; f++) {
  assert.equal(c.ph, f < 110 ? 'charge' : f < 231 ? 'rest' : 'run');
  const { x, y } = c;
  if (ref.positions[f]) {
    const [rx, ry] = ref.positions[f];
    assert.ok(Math.abs((x - x0) / px - rx) < 1e-8, f + ' f 横 ' + (x - x0) / px + ' 期待 ' + rx);
    assert.ok(Math.abs((y0 - y) / px - ry) < 1e-8, f + ' f 縦 ' + (y0 - y) / px + ' 期待 ' + ry);
    matched++;
  }
  T.qzMove(s, w, c);
  const dx = (c.x - x) / px, dy = (y - c.y) / px;
  assert.ok(Math.abs(dx - vx) <= 3 / 16 + 1e-8 && Math.abs(dy - vy) <= 6 / 16 + 1e-8);
  assert.ok(Math.abs(dx) <= 9.5 + 1e-8);
  if (f >= 109 && !stopped && Math.abs(dx) < 1e-8) stopped = f - 108;
  vx = dx; vy = dy;
}
assert.equal(stopped, 51);
console.log('QZ の突進の座標一致', matched, '点、突進 110 f、制動', stopped, 'f');

// 入力後に更新された自機・画面の位置だけを与える。QZ の座標は書き戻さない。
for (const [keys, { view, positions }] of Object.entries(ref.runs || {})) {
  const { w, s, c, x0, y0, setView } = start();
  let shift = 0, peakY = 0;
  for (const [f, [x, y]] of positions.entries()) {
    assert.equal(c.ph, 'charge');
    // 原作が画面中心の右 600 px に位置を戻した分は、運動による変位と区別する。
    if (f) shift += Math.min(0, view[f][2] + 600 - positions[f - 1][0]);
    assert.ok(Math.abs((c.x - x0) / px - (x - shift)) < 1e-8, keys + ' ' + f + ' f 横');
    peakY = Math.max(peakY, Math.abs((y0 - c.y) / px - y));
    setView(view[f + 1]);
    T.qzMove(s, w, c);
  }
  if (keys.includes('LEFT')) {
    assert.equal(shift, -23.9375);
    assert.ok(peakY <= 2 / 16 + 1e-8);
  } else {
    assert.equal(shift, 0);
    assert.ok(peakY < 1e-8);
    assert.equal(c.ph, 'rest');
  }
  console.log(keys, positions.length, 'f、原作の再配置', shift, 'px、縦の最大差', peakY.toFixed(4), 'px');
}
