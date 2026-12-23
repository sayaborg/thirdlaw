// 画面と地図の端に押しつけられても、体の傾きによらず、外へ抜けてやられない（設計の見直し 120。ヴァルケン ステージ 3 の通路のミサイルは、毎 f 横の速さを −4 px／f にして押す。前は、傾いた体が 1 点で当たって回り、左の端の外へ出てやられた）
const { play, frame } = require('./world.js'), S = require('../src/sim.js');
let bad = 0; const out = [];
for (const th of [0, 0.8, 1.6, 2.4, 3.1, 4.2, 5.2]) for (const om of [-8, 0, 8]) { const w = play('v:3', { enter: false }), s = w.st, m = w.m; for (let f = 0; f < 30; f++) frame(w, {});
  m.th = th; m.om = om; m.x = s.X(30); m.y = s.Y(1720) ; for (const f of m.feet) Object.assign(f, { st: 'AIR', mass: false, x: m.x, y: m.y - 2 }); let lo = 1e9;
  for (let f = 0; f < 100 && !w.over; f++) { m.vx = Math.min(m.vx, -4 * S.PXM * 60); m.hp = m.hpMax; frame(w, {}); lo = Math.min(lo, s.mx(m.x) - s.camL); }
  if (w.over || lo < 0) { bad++; out.push(`傾き ${th}・回る速さ ${om}：いちばん左 ${lo.toFixed(1)} px ${w.over ? w.over.why : ''}`); } }
console.log((bad ? 'NG  ' : 'ok  ') + '端に押しつける 21 通り：外へ出た ' + bad + ' ' + out.join('／')); process.exit(bad ? 1 : 0);
