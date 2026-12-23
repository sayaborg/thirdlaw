// 試作：場面 10 で走る物（5C）が動き出したあと、カメラが原作の右の限り（5C の地図の横 ＋256。2744 より小さくならず、道の終わりで 4352）を越えるかを見る（検証 399 章）。
//  自機は縦 500 に置き、床を右へ歩かせるだけ。使い方：node romtools/scratch/verify/v10run_proto.js [自機の始めの横 px …]
const { play, frame, put } = require('../../../tests/world.js');
for (const x0 of (process.argv.slice(2).length ? process.argv.slice(2) : ['2670', '2760']).map(Number)) { const w = play('v:10', { enter: false }), s = w.st, m = w.m; w.ghost = 1; const y0 = s.Y(500);
  put(w, s.X(x0), y0); const o = []; let over = 0, n = 0, e = null;
  for (let f = 0; f < 1200; f++) { m.hp = m.hpMax; frame(w, { mx: 1 }); e = (s.act || []).find(q => q.k === 0x5C) || e; const ex = e ? s.mx(e.x) : null, lim = Math.max(2744, e && e.go ? ex + 256 : 0); n++; if (s.camL > lim) over++;
    if (f % 150 === 0) o.push([f, 'カメラ' + Math.round(s.camL), '自機' + Math.round(s.mx(m.x)), '5C ' + (e ? Math.round(ex) + (e.go ? '走' : '待') : '-'), '限り' + Math.round(lim)].join(' ')); if (s.next) break; }
  console.log('始め', x0, '限りを越えた f', over, '/', n, '\n  ' + o.join('\n  ')); }
