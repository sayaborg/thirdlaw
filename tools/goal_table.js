// 段階 5（動きの調整）の目標との差の表：選べる機体ごとに、原作の実測を換算した値と、今の版で測った値を並べる（PLAN 6 章の 5）。
//  node tools/goal_table.js [動きの物差しの表のファイル]   表を渡すと、関節の範囲外・坂と段の跳び・止まる距離も並べる（tests/motion_matrix.js の出力）
//  目標：歩きの最高速は値の組の vWalk（原作の px／フレームの換算）、跳ぶ高さは tools/fit_jump.js の GOAL・DASH。1 G・平地
const S = require('../src/sim.js'), fs = require('fs'), { GOAL, DASH, height } = require('./fit_jump.js'), DT = 1 / 240;
const walk = k => { S.setWorld(S.G0); S.setSolids([[-1e5, 1e5, 0, -50]]); const w = S.newWorld(S.PSETS[k]); let d = 0; for (let i = 0; i < 12 / DT; i++) { if (i === 6 / DT) d = w.m.x; S.step(w, { mx: 1, walk: true, aimX: w.m.x + 30, aimY: w.m.y }, DT); } return (w.m.x - d) / 6; };   // 6〜12 秒の平均
const M = {}; if (process.argv[2]) for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const q = l.split('|').map(v => v.trim()); if (q.length > 9 && q[1] === '1G') (M[q[0]] = M[q[0]] || {})[q[2]] = q; }
const pc = (v, g) => `${v.toFixed(1)}（${v >= g ? '+' : '−'}${Math.abs((v / g - 1) * 100).toFixed(0)}%）`;
console.log('| 機体 | 歩き m/s 目標 → 今 | 短い跳び m | 長い跳び m | ダッシュから短く m | ダッシュから長く m |' + (process.argv[2] ? ' 止まる m | 坂・段で軽く跳ぶ m | 関節の範囲外 %（股/膝/足首） |' : '')); console.log('|' + '---|'.repeat(process.argv[2] ? 9 : 6));
for (const k in GOAL) { const g = GOAL[k], d = DASH[k], v = S.PSETS[k].vWalk, c = (h, goal) => `${goal.toFixed(1)} → ${pc(h, goal)}`, q = M[k];
  console.log(`| ${k} | ${c(walk(k), v)} | ${c(height(k, false), g[0] * g[2])} | ${c(height(k, true), g[1] * g[2])} | ${c(height(k, false, 0, 0, 1), d[0] * d[2])} | ${c(height(k, true, 0, 0, 1), d[1] * d[2])} |` + (q ? ` ${q['平地'][5]} | ${q['坂'][6].split('/')[0]}・${q['段'][6].split('/')[0]} | ${q['平地'][9]} |` : '')); }
