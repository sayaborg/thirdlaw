// 試作：武器ごとに 2 秒撃ち、跳んで着地し、出た出来事（m.ev）の名前と、page.html の表 SND でそれが何の音になるかを出す（検証 401 章。415 章で、番号を運ぶ出来事 se を番号ごとに数えるようにした）
//  使い方：node romtools/scratch/verify/sndev_proto.js
const fs = require('fs'), { play, frame, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const src = fs.readFileSync(__dirname + '/../../../src/page.html', 'utf8'), LAND_L = 0, SND = eval('({' + src.match(/\bSND = \{([\s\S]*?)\} \}, seBuf/)[1] + '}})');
const I = o => Object.assign({ ax: 0, ay: 0, move: 0, left: false, right: false, up: false, down: false, jump: false, thr: false, fire: false, dash: false }, o);
function run(w, inp, n) { const C = {}; for (let f = 0; f < n; f++) for (let k = 0; k < Math.round(1 / 60 / GM.DT); k++) { GM.tick(w, inp); for (const e of w.m.ev) { const q = !Array.isArray(e) ? e : e[0] === 'se' ? 'se ' + e[1] : e[0]; C[q] = (C[q] || 0) + 1; } } return C; }
const run1 = w => { const C = {}; GM.tick(w, I({ jump: true, jumpPressed: true })); for (const e of w.m.ev) { const q = !Array.isArray(e) ? e : e[0] === 'se' ? 'se ' + e[1] : e[0]; C[q] = (C[q] || 0) + 1; } return C; };
const show = (g, C) => Object.entries(C).map(([k, n]) => k + '×' + n + '→' + (k.startsWith('se ') ? k.slice(3) : [].concat(SND[g][k] || '鳴らない')[0])).join('、') || '出来事なし';
const T = { v: ['v:2', ['VULCAN', 'LASER', 'MISSILE', 'PUNCH', 'NAPALM']], l: ['l:1', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]], l2: ['l2:1', ['SG-V20', 'MG-120', 'GG-5714', 'ASR-15', 'PR-AT2', 'L-10000', 'NPM-310', 'GL-3B', 'MSL.45-A']] };
for (const g in T) { const [st, L] = T[g];
  for (const nm of L) { const w = play(st, { enter: false }); w.ghost = 1; run(w, I({}), 90); const a = w.m.wv || w.m.arms; let i = L.indexOf(nm);
    if (g === 'v') { a.lv[i] = Math.max(1, a.lv[i]); a.cur = a.use = i; } else if (g === 'l') { a.slots = [nm]; a.cur = a.use = 0; a.n[nm] = 99; } else { const b = S.l2Arms([nm]); w.m.arms = b; w.m.wv = w.m.wv && b; }
    let C; try { C = run(w, I({ fire: true }), 120); } catch (e) { C = {}; console.log(g, nm, '動かせず', e.message.slice(0, 80)); continue; } console.log(g, nm, show(g, C)); }
  const w = play(st, { enter: false }); w.ghost = 1; run(w, I({}), 90); console.log(g, '跳んで着地', show(g, [run1(w), run(w, I({ jump: true }), 40), run(w, I({}), 420)].reduce((o, C) => { for (const k in C) o[k] = (o[k] || 0) + C[k]; return o; }, {}))); }
console.log('曲：', ['v:1', 'v:7', 'v:17', 'l:8c', 'l2:3', 'l2:5', 'l2:6'].map(n => n + ' ' + GM.STAGES[n].bgm(play(n, { enter: false }))).join('、'));
