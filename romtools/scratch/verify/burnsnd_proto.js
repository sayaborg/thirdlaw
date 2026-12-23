// 検証 542：試作で、噴射を押し続けた時に出来事 burn（噴きはじめの音）が何回出るか。使い方：node burnsnd_proto.js [面 …]
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['v:1', 'v:10', 'l:1', 'l2:1']) {
  const w = W.play(id, { enter: false }), o = []; let on = 0, prev = 0;
  for (let f = 0; f < 700; f++) {
    w.m.hp = w.m.hpMax; const jump = f > 60 && !(f >= 75 && f < 78);
    for (let k = 0; k < 4; k++) { W.GM.tick(w, { mx: 0, my: 0, jump, jumpPressed: !k && (f === 61 || f === 78), aimX: w.m.x + 50, aimY: w.m.y }); if (w.m.ev.some(e => (Array.isArray(e) ? e[0] : e) === 'burn')) o.push(f); const b = !!w.m.boost; if (b && !prev) on++; prev = b; }
  }
  console.log(id, '噴きはじめ', on, '回　出来事 burn', o.length, '回', o.slice(0, 24).join(' '));
}
