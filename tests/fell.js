// 倒れた時の見せ方の組（検証 398 章。試作 436）：作品ごとの爆発の数と、種類ごとの違い。node tests/fell.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame, GM } = require('./world.js');
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
const kill = (w, o) => { w.blasts.length = 0; const e = Object.assign({ x: w.m.x + 5, y: w.m.y, hp: 0, hp0: 1, type: 'l2fly' }, o); S.felled(w, e); return w.blasts; };
for (const [id, o, n, art, t] of [['v:4', {}, 1, 'vcloud', 'ヴァルケンの敵：炎の輪 1 組（$84:92FC）'], ['v:4', { fell: null }, 0, null, 'ヴァルケンの歩兵：何も出ない'], ['v:4', { fell: 'vmute' }, 1, undefined, 'ヴァルケン種類 78：その場の炎 1 つ'],
  ['l2:4', {}, 1, undefined, 'レイノス2 の敵：爆発 1 つ（$06036938）'], ['l2:4', { fell: 'l2big' }, 5, undefined, 'レイノス2 の飛ぶ艇と門：同時に 5 つ（$06036C70）']]) {
  const w = play(id), b = kill(w, o), hp = w.m.hp; const ok = b.length === n && (!n || b[0].B.art === art) && b.every(q => q.B.every === 0); frame(w, {}); const boom = w.m.ev.filter(e => e[0] === 'boom').length; say(ok && boom >= n && w.m.hp === hp, t + '：' + n + ' 組、傷なし'); }
// 作品の形は、その作品の物だけが引く（検証 574.2）：人型・盾の機体も、ヴァルケンの外では作品のふつうの形
{ const T = ['v:4', 'l:1', 'l2:4'].map(id => { const w = play(id), n0 = w.loose.length; return ['suit', 'walker', 'l2fly'].map(type => { const n = w.loose.length, b = kill(w, { type }); return b.length + (b[0].B.art || '') + (w.loose.slice(n).some(o => o.shed) ? '片' : ''); }).join(); }), want = ['1vcloud片,1vcloud片,1vcloud', '3,3,3', '1,1,1'];
  say(T.every((t, i) => t === want[i] || i === 1 && t.split(',').every(q => q[0] === '3' && !/片/.test(q))), '人型・盾の機体・ほか の倒れ方：ヴァルケン ' + T[0] + '、レイノス ' + T[1] + '、レイノス2 ' + T[2]); }
// 雲は地形を見ずに、面の重力で落ちる（検証 574.1。原作は 28 f で 34 px）
{ const w = play('l:1'), P = S.GAME_U.l.px; w.ghost = 1; for (let i = 0; i < 90; i++) frame(w, {}); w.blasts.length = 0; const y0 = w.m.y - 4; S.blastAdd(w, 'ly16', w.m.x + 5, y0); const b = w.blasts[0]; let y = 0; for (let f = 0; f < 28; f++) { frame(w, {}); if (w.blasts.includes(b)) y = (y0 - b.y) / P; } const want = S.getG() * (28 / 60) ** 2 / 2 / P; say(Math.abs(y - want) <= 1, 'レイノスの雲：28 f で ' + y.toFixed(1) + ' px 下がる（面の重力で ' + want.toFixed(1) + '）'); }
{ const w = play('l:1'); kill(w, {}); say(w.blasts.length === 3, 'レイノスの敵：雲 3 つ（$7A30）'); }
{ const w = play('v:4'), e = { x: 0, y: 0, hp: 5, hp0: 5, type: 'l2fly' }; S.harmEn(w, e, 2); say(e.hp === 3 && e.hitN === 2 && e.hitF != null, '傷を受けた f と量を物が持つ'); }
// 光る物の組（検証 568）：シャトルの部品は全身を光らせ、岩・樽・種類 28 は光らない。傷は撃たれた物だけが受ける
{ const w = play('v:8'), s = w.st, L = w.enemies.filter(e => e.type === 'v8part'), H = Object.values(s.hull), hp = H.map(h => h.hp).join(); S.harmEn(w, L[0], 5); const e = { x: 0, y: 0, hp: 9, type: 'l2fly', glow: [] }; S.harmEn(w, e, 2); const c = { x: 0, y: 0, hp: 9, type: 'l2fly', hard: 1 }; S.harmEn(w, c, 2);
  say(H.length === 3 && H.every(h => h.hitN === 5) && H.map(h => h.hp).join() === hp && L[0].hp === L[0].hp0 - 5 && e.hp === 7 && e.hitF == null && c.hp === 9 && c.hitF == null, 'シャトルは全身が光り、光らない物は傷だけ、受けない間は傷も光も無し'); }
{ const T = VS.kit.l2t.L2HIT; const n = d => T.find(q => d >= q[0])[1]; say([1, 49, 50, 199, 200].map(n).join() === '5,5,9,9,17,'.slice(0, -1), 'レイノス2 の水色の長さ：傷 1・49・50・199・200 で ' + [1, 49, 50, 199, 200].map(n).join('・') + ' f（原作 5・5・9・9・17）'); }
// 続く爆発（検証 402 章。試作 439）：強い相手は、倒れたあとその場で 16 f ごとに 11 個。場面 10 の走る物は 8 f ごとに 12 個、物から横 80〜335・下 −32〜95 px
{ const T = VS.kit.l2t, run = (id, name) => { const w = play(id, { enter: false }), x = w.m.x + 5, y = w.m.y, at = [], P = S.GAME_U[w.game].px; w.ghost = 1; frame(w, {}); w.blasts.length = 0; S.blastAdd(w, name, x, y); for (let f = 0; f < 200; f++) for (let k = 0; k < 4; k++) { w.m.ev = []; GM.tick(w, {}); for (const e of w.m.ev) if (e[0] === 'boom') at.push([f, (e[1] - x) / P, (e[2] - y) / P]); } return at; };
  const rng = (q, i) => [Math.min(...q.map(a => a[i])), Math.max(...q.map(a => a[i]))].map(v => Math.round(v)), gap = q => [...new Set(q.slice(1).map((a, i) => a[0] - q[i][0]))].join('・');
  const a = run('l2:4', 'l2die'), b = run('v:10', 'run10'), [ax, ay, bx, by] = [rng(a, 1), rng(a, 2), rng(b, 1), rng(b, 2)];
  say(a.length === 11 && gap(a) === '16' && ax[0] >= -16 && ax[1] <= 16 && ay[0] >= 0 && ay[1] <= 32, 'レイノス2 の強い相手：' + a.length + ' 個、間 ' + gap(a) + ' f、横 ' + ax.join('〜') + '・上 ' + ay.join('〜') + ' px');
  say(b.length === 12 && gap(b) === '8' && bx[0] >= 80 && bx[1] <= 336 && by[0] >= -96 && by[1] <= 33, '場面 10 の走る物：' + b.length + ' 個、間 ' + gap(b) + ' f、横 ' + bx.join('〜') + '・上 ' + by.join('〜') + ' px'); }
// 場面 16 の伸びる柱（種類 7A。$82:FA98。プ。試作 583）：下の端から 2 f ごとに 1 段（16 px）ずつ、爆発を残して消える。音 29 は始めの 1 つだけ
{ const w = play('v:16'), s = w.st, P = S.PXM; w.ghost = true; for (let i = 0; i < 60; i++) frame(w, {}); s.todo.length = 0; s.todo.push({ k: 0x7A, x: s.camL + 290, y: s.my(S.groundAt(w.m.x, w.m.y)) - 130 }); for (let i = 0; i < 15; i++) frame(w, {});
  const e = s.act.find(q => q.k === 0x7A), n = Math.ceil(e.len / 16), top = e.top, at = [], left = [], seen = new Set(); w.blasts.length = 0; e.hp = 0; S.felled(w, e);
  for (let f = 0; f < 2 * n + 4; f++) { for (const b of w.blasts) if (!seen.has(b)) { seen.add(b); at.push([f, Math.round(s.my(b.y) - top) / 16, b.B.se]); } left.push(w.loose.filter(o => o.pic === 'v16col').length); frame(w, {}); }
  say(n > 2 && at.length === n && at.every((q, i) => q[1] === n - i && q[2] === (i ? '' : 'v:29') && Math.abs(q[0] - 2 * i) <= 1) && left[0] === n && left[2 * n + 2] === 0, '場面 16 の柱：' + n + ' 段、爆発の［f, 上からの段］' + at.map(q => q[0] + ',' + q[1]).join(' ') + '、残る段 ' + left.join('')); }
