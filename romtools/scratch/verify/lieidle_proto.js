// 試作：場面 14 の相手に、倒れている間は入力を出さない操縦をかぶせ、寝ている f を比べる（検証 435.5 の案 2・3 の確かめ）。使い方：node romtools/scratch/verify/lieidle_proto.js
const { play, GM } = require('../../../tests/world.js');
for (const mode of ['今', '入力なし', '入力なし・燃料なし']) { const w = play('v:14', { enter: false }), m = w.m, s = w.st; w.ghost = 1; let lie = 0, n = 0, mx = 0, k = 0, hot = 0;
  for (let f = 0; f < 7200; f++) { m.hp = m.hpMax; const e = s.ace; if (e && !e.pp) { const p = e.pp = e.pilot; if (mode !== '今') e.pilot = (a, b, c, d) => e.w && Math.abs(e.w.m.th) > 1.25 ? { mx: 0, jump: false } : p(a, b, c, d); }
    for (let i = 0; i < 4; i++) { if (mode.endsWith('燃料なし') && e && e.w) e.w.m.fuel = 1; GM.tick(w, {}); }
    if (e && e.w) { const l = Math.abs(e.w.m.th) > 1; if (l) { lie++; k++; mx = Math.max(mx, k); if (e.w.m.boost) hot++; } else { if (k) n++; k = 0; } } }
  console.log(mode, '寝ている f', lie, '起きた回数', n, '最長', mx, '寝て噴く f', hot); }
