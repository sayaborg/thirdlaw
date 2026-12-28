// 任務中の目標（画面の左上の 1 行）：ヴァルケン・レイノス・レイノス2 の、操作のある面には、始めの 2 秒のうちに次にする事が出る。文が長すぎず、文でない値（undefined・NaN）が混じらない
const { play, frame, GM } = require('./world.js'), O = require('../src/order.js'), TALKONLY = ['v:15'];   // v:15：会話だけの場面
let bad = 0, n = 0; const L = GM.MISSIONS.filter(m => ['v', 'l', 'l2'].includes(m.game)).flatMap(m => m.st);
for (const st of L) { const w = play(st), seen = new Set(); for (let f = 0; f < 120; f++) { frame(w, {}); const h = GM.STAGES[st].mod.hud(w), t = O.goal(h.goal, w.m); if (t) seen.add(t.replace(/[\d.]+/g, '#')); }
  const T = [...seen], ng = TALKONLY.includes(st) ? T.length : !T.length || T.some(t => /undefined|NaN|null/.test(t) || t.length > 48); if (ng) bad++; n++; if (ng || process.argv[2]) console.log((ng ? 'NG  ' : 'ok  ') + st + '　' + T.join('／')); }
console.log((bad ? 'NG  ' : 'ok  ') + '目標の表示：' + n + ' 面のうち、直す所 ' + bad); process.exitCode = bad ? 1 : 0;
