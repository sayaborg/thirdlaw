// 試作：レイノス2 で、込め直しの途中に持ちかえて待ち、もどしてから撃てるまでの f（検証 640.3。実機は l2pausereload.py・375.2）。使い方：node reloadswap_proto.js
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const hold of [0, 30, 60, 240]) { const w = play('l2:1', { enter: false }), m = w.m, a = m.wv, st = i => { w.enemies.length = 0; m.hp = m.hpMax; frame(w, i); }, aim = {};
  const to = nm => { for (let i = 0; i < 9 && a.slots[a.cur] !== nm; i++) if (A.nextArm(m)) A.kitOf(m).first(a); if (a.slots[a.cur] !== nm) throw Error('持ちかえられない ' + nm); }; to('SG-V20'); for (let f = 0; f < 60; f++) st({}); const g = a.ws['SG-V20']; g.mag = 1; let f = 0;
  while (g.res === A.L2WPN['SG-V20'].res && f++ < 60) st({ fire: f % 4 < 2 }); const r0 = g.rel; for (let i = 0; i < 10; i++) st({});
  if (hold) { to('MG-120'); for (let i = 0; i < hold; i++) st({}); to('SG-V20'); } const r1 = g.rel, mag = g.mag; let n = 0; while (g.mag >= mag && n++ < 400) st({ fire: n % 4 < 2 });
  console.log('控えに ' + hold + ' f：込め直しの残り 始め ' + (r0 * 60).toFixed(0) + ' f → もどした時 ' + (r1 * 60).toFixed(0) + ' f、もどしてから撃てるまで ' + n + ' f'); }
