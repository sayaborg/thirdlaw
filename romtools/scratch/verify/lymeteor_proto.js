// 試作：1 面目の始めに降るミサイル（出た f・横・落ちるまでの f・縦の速さ）と、自機の傷、2・7a 面目の始めの味方が画面を出る f（検証 604 章、試作 640 の照らし）
// 使い方：node romtools/scratch/verify/lymeteor_proto.js
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), { px: PX, vpf: V } = A.gameUnits('l');
{ const w = play('l:1'), s = w.st, on = new Map(); let hurt = 0;
  for (let f = 0; f < 760; f++) { w.m.hp = w.m.hpMax; frame(w, {}); hurt += (w.m.hpMax - w.m.hp) / w.dmgJ;
    const L = w.loose.filter(o => o.pic === 'lmeteor');
    for (const o of L) { const p = [Math.round(s.mx(o.x) - s.camL), Math.round(s.my(o.y) - s.camT), (o.vx / V).toFixed(2), (-o.vy / V).toFixed(2)]; if (!on.has(o)) on.set(o, [f, p]); on.get(o)[2] = p; }
    for (const [o, q] of on) if (!L.includes(o)) { console.log('降る物 出', q[0], '数え', s.f - f + q[0], '横・縦', q[1].join(' '), '長さ', f - q[0], '消えた所', q[2].join(' ')); on.delete(o); } }
  console.log('自機の傷', hurt.toFixed(1), '自機', s.mx(w.m.x) - s.camL | 0, s.my(w.m.y) - s.camT | 0); }
for (const id of ['l:2', 'l:7a', 'l:8a']) { const w = play(id), s = w.st, on = new Map();
  for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; frame(w, {}); const L = w.enemies.filter(e => e.ally && e.pset && !e.fix); 
    for (const e of L) { const p = [Math.round(s.mx(e.x) - s.camL), Math.round(s.my(e.y) - s.camT)]; if (!on.has(e)) on.set(e, [f, p]); on.get(e)[2] = p; }
    for (const [e, q] of on) if (!L.includes(e)) { console.log(id, '味方 出', q[0], q[1].join(' '), '消えた', f, q[2].join(' ')); on.delete(e); } }
  console.log(id, '残り', on.size, [...on.values()].map(q => q[0] + '：' + q[2]).join(' | ')); }
