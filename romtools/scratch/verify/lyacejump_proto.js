// 検証 537：試作の 5 面目の強い機体が、自機の高さ（DY px。＋が下）でいつ跳び、宙に居続けるか。原作は lyacejump.py
const T = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const DY of [0, -40, -100]) { const w = T.play('l:5', { enter: false }), s = w.st, m = w.m; let e = null, J = [], air = false, t0, Y = [], n = 0; s.met = 1; 
  for (let f = 0; f < 9000 && n < 900; f++) { if (!e) { if (s.f < 7100) s.f = 7100; } m.hp = 1e9; T.frame(w, {}); e = s.ace; if (!e) continue; n++; e.hp = 25; if (n === 40) console.log("欄", Object.keys(e).join(" ").slice(0, 300));
    if (n > 5) T.put(w, e.x - 150 * A.LY_PX, e.y - DY * A.LY_PX); Y.push(e.y / A.LY_PX); }
  console.log('DY', DY, '出た', !!e, '高さ', Y.filter((_, i) => i % 30 === 0).map(y => Math.round(y - Y[Y.length - 1])).join(',')); }
