// 試作：平らな所で、立った所からダッシュ（ローラー）で 10・20 m/s に届くまでの秒と、2 秒で進む m を、版ごとに測る（検証 652 章）。使い方：node rollstart_proto.js 版の置き場 …
for (const R of process.argv.slice(2)) { const { play, frame } = require(R + '/tests/world.js'), o = [];
  for (const mech of ['v', 'l', 'l2']) { const w = play('t:flat', { enter: false, mech }), m = w.m, st = i => { m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); }; for (let f = 0; f < 90; f++) st({}); const x0 = m.x; let a = 0, b = 0, d = 0;
    for (let f = 1; f <= 900 && !b; f++) { st({ mx: 1, dash: true }); if (!a && m.vx >= 10) a = f / 60; if (m.vx >= 20) b = f / 60; if (f === 120) d = m.x - x0; }
    o.push(`${mech} 10 m/s ${a.toFixed(2)} 秒・20 m/s ${b.toFixed(2)} 秒・2 秒で ${d.toFixed(1)} m${m.fallen ? ' 倒れた' : ''}`); }
  console.log(R.split('/').pop(), o.join(' | ')); }
