// レイノス2 の、倒れた体が残る決まり（検証 457.3。試作 500）：倒れて 7〜8 f は倒れた時の姿が見え、当たらず、倒れた時の速さで動く。ほかの 2 作品では残らない
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
let ng = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) ng++; };
function fall(n, type) { const w = play(n, { enter: false }), s = w.st; w.ghost = 1; let e = null;
  for (let i = 0; i < 26 && !e; i++) { put(w, s.X(s.W * (i + .5) / 26), w.m.y); for (let f = 0; f < 90 && !e; f++) { w.m.hp = w.m.hpMax; frame(w); e = f > 20 && w.enemies.find(q => q.vart === type && !q.ally && q.hp > 0); } }
  if (!e) return null; const v = S.velOf(w, e); e.hp = 0; S.felled(w, e); const o = w.loose.find(q => q.of); if (!o) return { f: 0 };
  let f = 0; const dead = !w.enemies.some(q => q.hp > 0 && q === e); while (w.loose.includes(o) && f < 30) { frame(w); f++; } return { f, dead, dx: Math.abs(o.x - o.from[0] - v[0] * 7 / 60) }; }
for (const [n, t] of [['l2:1', 'l2_1_r1'], ['l2:1', 'l2_1_r3'], ['l2:5', 'l2_5_r14']]) { const r = fall(n, t);
  say(r && r.dead && r.f >= 7 && r.f <= 8 && r.dx < .5, n + ' ' + t + '：倒れた体が残る ' + (r ? r.f + ' f（原作 7〜8）、当たらない ' + r.dead + '、速さどおりに動いた所との差 ' + (r.dx || 0).toFixed(2) + ' m' : '敵が出ない')); }
for (const n of ['v:5', 'l:1']) { const w = play(n, { enter: false }); let e; for (let f = 0; f < 1200 && !(e = w.enemies.find(q => q.hp > 0 && !q.ally)); f++) { w.m.hp = w.m.hpMax; frame(w); } if (!e) { say(false, n + '：敵が出ない'); continue; } e.hp = 0; S.felled(w, e); say(!w.loose.some(q => q.of), n + '：倒れた体は残らない'); }
process.exit(ng ? 1 : 0);
