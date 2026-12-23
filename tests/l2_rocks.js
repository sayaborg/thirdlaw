// レイノス2 任務 2 の落石（R7）の進む速さ（見直し 84。検証 376.2）：実機の岩 77 個と同じ所・同じ速さから転がして、同じ横の位置に着くまでの f を比べる。node tests/l2_rocks.js
//  実機の値：docs/handoff/measure/l2_rock_start_20261222.json（1 行 ＝ [大きさ, 横, 縦, 横の速さ, 縦の速さ（px／f。縦は下が＋）, 終わりの横, かかった f]。取り方は romtools/scratch/verify/l2rocktrack.py）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play } = require('./world.js'), PX = S.gameUnits('l2').px, rows = require('../docs/handoff/measure/l2_rock_start_20261222.json');
const w = play('l2:2'), s = w.st, T = VS.kit.l2t, med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]; w.ghost = 1; T.l2free(s); w.m.x = s.X(6000);   // 自機は遠くへ（岩に当たると割れて止まる）
let d = 0, n0 = 0, n1 = 0; const v0 = [], v1 = [];
for (const [sz, x, y, vx, vy, x1, n] of rows) { const e = { type: 'l2fly', ext: 1, h: 'r7', par: sz, sz, hp: 1, x: s.X(x), y: s.Y(y), vx, vy: vy, still: 0 }; let k = 0; for (; k < 2000 && s.mx(e.x) > x1 && !e.gone && e.hp > 0; k++) T.L2H.r7(s, w, e);
  d += x - x1; n0 += n; n1 += k; v0.push((x - x1) / n); v1.push((x - x1) / k); }
const a = d / n0, b = d / n1, ok = rows.length === 77 && Math.abs(b / a - 1) < 0.1 && Math.abs(med(v1) / med(v0) - 1) < 0.15;
console.log((ok ? 'ok  ' : 'NG  ') + '落石 ' + rows.length + ' 個：左へ進む平均 ' + b.toFixed(2) + ' px／f（実機 ' + a.toFixed(2) + '）、岩ごとの中央 ' + med(v1).toFixed(2) + '（実機 ' + med(v0).toFixed(2) + '）'); process.exit(ok ? 0 : 1);
