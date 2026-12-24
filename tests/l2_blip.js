// レイノス2 の小さい地図に出る形（物の欄 blip。試作 643）：始めの艦と QZ・補給部隊は出て、味方の人型は出ない。区域が替わると始めの艦は出ない
const A = require('../src/sim.js'), { play, frame } = require('./world.js'); let bad = 0;
const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) bad++; };
for (const n of [5, 6]) { const w = play('l2:' + n, { enter: false }), s = w.st, [l, a, t, b] = s.hull, x = s.mx(w.m.x), y = s.my(w.m.y);
  say(x > l && x < l + a && y > t - 16 && y < t + b, '任務 ' + n + '：始めの自機は、小さい地図の艦の四角の上にいる（左から ' + Math.round(x - l) + '／' + a + ' px）');
  say(w.enemies.filter(e => e.ally).every(e => !e.blip), '任務 ' + n + '：味方と艦の砲台は出ない（実）'); }
{ const w = play('l2:7', { enter: false }); frame(w, {}); const L = w.enemies.filter(e => e.blip);
  say(L.filter(e => e.blip === 1).length === 12, 'QZ：砲の印 ' + L.filter(e => e.blip === 1).length + '（実機 12。芯は欄が無くても出る）'); say(L.some(e => Array.isArray(e.blip) && e.blip.length === 2), 'QZ：体の四角 2 つ'); }
process.exitCode = bad ? 1 : 0;
