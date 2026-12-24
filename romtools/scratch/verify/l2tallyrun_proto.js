// 試作：レイノス2 の任務を自動の操縦（tools/playthrough.js）で終わりまで動かし、成績（tally）を出す（検証 639 章）。
// 使い方：node romtools/scratch/verify/l2tallyrun_proto.js l2:1 [上限の f]
const { GM } = require('../../../tests/world.js'), T = GM.GAMES.l2.tally, a = GM.after, seen = new WeakSet();
const L2 = GM.GAMES.l2, arms = L2.arms; L2.arms = (g, ...r) => arms(g.concat(L2.gear.init.slice(g.length)), ...r);   // 操縦の表 GEAR は武器 3 つだけなので、残りの枠（装甲・装置・盾）を始めの組で埋める
const S = require('../../../src/sim.js'), KILL = +process.env.KILL, age = new WeakMap();   // KILL=n：画面に n f 映った敵を倒し、受けた傷を 0 にする（得点の上限を見る）
const reap = w => { w.hurtSum = 0; const s = w.st; for (const e of w.enemies.concat(s.act || [])) { if (!(e.hp > 0) || e.ally || !isFinite(e.x)) continue; const x = s.mx(e.x) - s.camL; if (Math.abs(e.x - w.m.x) > 26 || Math.abs(e.y - w.m.y) > 18) continue; const n = (age.get(e) || 0) + 1; age.set(e, n); if (n >= KILL) { e.hp = 0; S.felled(w, e); } } };
GM.after = w => { if (KILL) reap(w); const r = a(w); if (r && !seen.has(w)) { seen.add(w); const q = T(w), s = w.st; console.log('成績', JSON.stringify({ over: w.over && w.over.why || '成功', gl: s.gl, won: s.won, ...q }), '1 秒の EP', (q.ep / q.sec).toFixed(1)); } return r; };
process.argv = [process.argv[0], 'playthrough', process.argv[2], process.argv[3] || '36000']; require('../../../tools/playthrough.js');
