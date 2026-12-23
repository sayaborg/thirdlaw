// ヴァルケンの敵の機体は、着くたびに 32 f 止まる（検証 359.1。試作 384）。その間は歩かず跳ばない。node tests/land_hold.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const seen = {}; for (const [st, sec] of [['v:0', 90], ['v:7', 90], ['v:9', 60], ['v:10', 60], ['v:12', 90], ['v:13', 60], ['v:14', 40]]) { const w = play(st, { enter: false }); w.ghost = 1; const T = new Map();
  for (let f = 0; f < sec * 60; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1, jump: f % 200 < 30 });
    for (const e of w.enemies) { if (!e.w || e.hp <= 0) continue; const L = e.land || e.pilot && e.pilot.land || !e.pilot && e.type === 'suit' && S.VLAND; if (!L) continue; const a = S.inAir(e.w.m), q = T.get(e) || { up: 0 }; T.set(e, q);
      if (a) q.v = Math.max(q.was ? q.v : 0, -e.w.m.vy); if (q.was && !a && q.v ** 2 / 2 / S.getG() > 8 * PX) { q.n = 0; } if (q.n != null && !a) { q.n++; if (q.n > 2 && (e.dir || e.w.m.jump)) { const k = (e.pset || e.type) + (L.hold !== 32 ? '(' + L.hold + ')' : ''); (seen[k] = seen[k] || []).push(q.n - 1); q.n = null; } else if (q.n > 200) q.n = null; } else if (a) q.n = null; q.was = a; } } }
const all = Object.entries(seen), bad = all.filter(([k, v]) => v.some(n => n < (k.includes('(12)') ? 11 : 31)));
say(all.length >= 3 && !bad.length, '着いてから、次に歩くか跳ぶまで（f）：' + all.map(([k, v]) => k + ' ' + Math.min(...v) + '〜' + Math.max(...v) + '（' + v.length + ' 回）').join('、') + '（原作 32、場面 14 の相手 12）');
