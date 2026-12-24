// ヴァルケン ステージ1 の時間で円盤を出す仕掛け（種類 02。解析 82 の 4.1・84 の 11 章）を確かめる
//  自機を仕掛けの近くに止めて 32768 フレーム進め、32768 フレーム目に円盤が画面の左の外 x −16・画面の上から 64〜191 px に出ることを見る
const A = require('../src/sim.js'), S = require('../src/stage1boss.js'), ST = require('../src/stage1.js').STAGE1;
const t0 = ST.objs.find(o => o[0] === S.SAUCER.kind);
if (!t0) { console.log('仕掛けが無い（仮の地形）。とばす'); process.exit(0); }
const w = { m: { P: A.PSETS.valken, x: S.X(t0[1] + 128), y: S.Y(t0[2] + 112), vx: 0, vy: 0, facing: 1, ev: [] }, enemies: [], shots: [] }; S.init(w);
let first = 0;
for (let f = 1; f <= 2 * 32768 + 2; f++) { S.step(w, 1 / 60); if (!first && w.enemies.some(e => e.type === 'saucer')) first = f; }
// 1 回の呼び出しで原作の 1 フレーム（前は拍子の端数 acc を秒で書きこんでいた。段階 3 で拍子はフレームで数える）
const L = w.st.camL, T = w.st.camT;   // 画面の左上（検証 148。試作 343）
const at = w.enemies.filter(e => e.type === 'saucer').map(e => [Math.round(e.x / A.PXM + ST.px0 - L), Math.round(ST.py0 - e.y / A.PXM - T)]);
const ok = first === 32768 && at.length >= 2 && at.every(p => p[0] === -16 && p[1] >= 64 && p[1] <= 191);
console.log('最初に出たフレーム ' + first + '（原作 32768）、出た数 ' + at.length + '、画面に対する位置 ' + JSON.stringify(at.slice(0, 4)) + '　' + (ok ? 'OK' : 'NG'));
process.exit(ok ? 0 : 1);
