// 足が床を踏んでいられるのは、床へ引く力（重力か磁石）がある間だけ（検証 381.2・382.2。試作 406）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let ng = 0; const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) ng++; };
const st = m => m.feet.map(f => f.st).join('・');
const go = (mag, inp) => { const w = play('t:flat', { enter: false }), m = w.m; for (let i = 0; i < 60; i++) frame(w, {}); const s0 = st(m); S.setGravity(0); w.aMag = mag; frame(w, {}); const s1 = st(m), x = m.x, y = m.y; for (let i = 0; i < 180; i++) frame(w, inp); return { s0, s1, dx: m.x - x, dy: m.y - y }; };
const up = go(0, { my: 1 }), side = go(0, { mx: 1 }), mag = go(9.8, {});
say(up.s0 === 'ST・ST' && up.s1 === 'AIR・AIR' && up.dy > 10 && side.dx > 10, '立っている間に重力が 0 になる：足 ' + up.s0 + ' → ' + up.s1 + '、180 f 噴いて上へ ' + up.dy.toFixed(0) + ' m・横へ ' + side.dx.toFixed(0) + ' m（前は 0.0 m）');
say(mag.s1 === 'ST・ST' && Math.abs(mag.dy) < 0.3, '磁石があれば立ったまま：足 ' + mag.s1 + '、縦のずれ ' + mag.dy.toFixed(2) + ' m');
process.exitCode = ng ? 1 : 0;
