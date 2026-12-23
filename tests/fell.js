// 倒れた時の見せ方の組（検証 398 章。試作 436）：作品ごとの爆発の数と、種類ごとの違い。node tests/fell.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
const kill = (w, o) => { w.blasts.length = 0; const e = Object.assign({ x: w.m.x + 5, y: w.m.y, hp: 0, hp0: 1, type: 'l2fly' }, o); S.felled(w, e); return w.blasts; };
for (const [id, o, n, art, t] of [['v:4', {}, 1, 'vcloud', 'ヴァルケンの敵：炎の輪 1 組（$84:92FC）'], ['v:4', { fell: null }, 0, null, 'ヴァルケンの歩兵：何も出ない'], ['v:4', { fell: 'one' }, 1, undefined, 'ヴァルケン種類 78：その場の炎 1 つ'],
  ['l2:4', {}, 1, undefined, 'レイノス2 の敵：爆発 1 つ（$06036938）'], ['l2:4', { fell: 'l2big' }, 5, undefined, 'レイノス2 の飛ぶ艇と門：同時に 5 つ（$06036C70）']]) {
  const w = play(id), b = kill(w, o), hp = w.m.hp; const ok = b.length === n && (!n || b[0].B.art === art) && b.every(q => q.B.every === 0); frame(w, {}); const boom = w.m.ev.filter(e => e[0] === 'boom').length; say(ok && boom >= n && w.m.hp === hp, t + '：' + n + ' 組、傷なし'); }
{ const w = play('l:1'); kill(w, {}); say(w.blasts.length === 3, 'レイノスの敵：雲 3 つ（$7A30）'); }
{ const w = play('v:4'), e = { x: 0, y: 0, hp: 5, hp0: 5, type: 'l2fly' }; S.harmEn(w, e, 2); say(e.hp === 3 && e.hitN === 2 && e.hitF != null, '傷を受けた f と量を物が持つ'); }
{ const T = VS.kit.l2t.L2HIT; const n = d => T.find(q => d >= q[0])[1]; say([1, 49, 50, 199, 200].map(n).join() === '5,5,9,9,17,'.slice(0, -1), 'レイノス2 の水色の長さ：傷 1・49・50・199・200 で ' + [1, 49, 50, 199, 200].map(n).join('・') + ' f（原作 5・5・9・9・17）'); }
