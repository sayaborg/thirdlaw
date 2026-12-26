// レイノス 4a：いっしょに落ちている間の物の動き（検証 497・498。試作 541）。画面の中の 1 f の動き [横, 下] px
const { play, frame } = require('./world.js'), w = play('l:4a', {}), T = new Map(); let ok = true;
const say = (b, t) => { ok = ok && b; console.log((b ? 'ok ' : 'NG ') + t); };
let gone = true, seen = 0, slow = 0, sink = 0;   // slow：枠が行き着く速さになる前の最後の f。背景に対する速さは、そのあとに出た物で見る
for (let f = 0; f < 1700 && !w.st.next; f++) { frame(w, {}); w.m.hp = w.m.hpMax; const s = w.st;
  for (const e of [...w.enemies, ...w.shots.filter(q => !q.own)]) { if (!T.has(e)) T.set(e, { k: e.type || 'shot', f, P: [] }); T.get(e).P.push([s.mx(e.x) - s.camL, s.my(e.y) - s.camT]); }
  if (!w.air) seen = f; if (!w.air || s.sink - sink < 4.08) slow = f; sink = s.sink || 0; }
const L = [...T.values()].filter(q => q.P.length > 30), v = (q, a, n = 5) => [0, 1].map(i => (q.P[a + n][i] - q.P[a][i]) / n), txt = a => a.map(x => x.toFixed(2)).join('・');
const crew = L.filter(q => q.k === 'lyallyd' && q.f < seen), al = L.filter(q => q.k === 'lyallyd' && q.f > seen), by = k => L.filter(q => q.k === k && q.f > slow).map(q => v(q, 20)), near = (V, x, y, t = 0.05) => V.length > 0 && V.every(a => Math.abs(Math.abs(a[0]) - x) < 0.1 && Math.abs(a[1] - y) < t);
say(crew.length === 2 && crew.every(q => Math.abs(v(q, 60)[0] - 0.25) < 0.03 && v(q, 60)[1] > 0.7), '先に降りる味方 2 機：60 f 目 ' + crew.map(q => txt(v(q, 60))).join('、') + '（横 0.25 のまま、本物の重力で落ちる）');
const mid = V => [V.map(a => [Math.abs(a[0]), a[1]])].map(U => [0, 1].map(i => U.map(a => a[i]).sort((a, b) => a - b)[U.length >> 1]));   // 真ん中の 1 機（味方とこすれて遅れる機体があるため）
say(near(mid(by('lyfall')), 2, -3.08, 0.2), '撃つ敵 ' + by('lyfall').map(txt).join('、') + '（原作 ±2・−3.08）');
say(near(by('lyrock'), 2.5, -3.58), '落ちる岩 ' + by('lyrock').map(txt).join('、') + '（原作 −2.5・−3.59）');
{ const S = by('shot'); say(S.length > 0 && S.every(a => Math.abs(a[1] + 1.08) < 0.05), '撃つ敵の弾の縦 ' + S.map(a => a[1].toFixed(2)).join('、') + '（原作 −1.09）'); }
say(al.length > 0 && al.every(q => v(q, 100)[1] > v(q, 5)[1] + 0.8), '降りてくる味方：5 f 目 ' + al.map(q => txt(v(q, 5))).join('、') + '、100 f 目 ' + al.map(q => txt(v(q, 100))).join('、') + '（速くなり続ける）');
process.exit(ok ? 0 : 1);
