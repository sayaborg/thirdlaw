// ヴァルケン 場面 16 の 7A・78、場面 10 の 60、場面 17 の最後の敵を、原作の値（解析 83）と比べる。試作 217
//   node tests/valken_83.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), PX = S.PXM;
const { play, frame } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function mkw(n) { const w = play(VS.id(n)), s = w.st; if (s.todo) s.todo = []; return { w, s }; }
const go = (w, n, fn) => { for (let f = 0; f < n; f++) { frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); if (fn) fn(f); } };   // 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 46）
const out = [];
{ // 7A：下へ伸びる柱（自機から離して置く）
  const { w, s } = mkw(16), m = w.m; w.ghost = true; go(w, 60); const gy = s.my(S.groundAt(m.x, m.y)); s.todo.push({ k: 0x7A, x: s.camL + 290, y: gy - 130 }); go(w, 1);
  const e = s.act.find(q => q.k === 0x7A), L = [e.len]; let stop = null; for (let f = 1; f < 60 && e.hp > 0; f++) { go(w, 1); L.push(e.len); if (!e.run && stop === null) stop = f; }
  out.push('7A：長さ ' + L.slice(0, 5).map(v => v.toFixed(1)).join('・') + '…、' + stop + ' f 目に地形で止まった（長さ ' + e.len.toFixed(0) + '）（原作：8・8.4・9.1・10.3…、下の端の速さ 0.375 から毎フレーム ＋0.375）'); }
{ // 7A：触れると傷 4 で砕ける
  const { w, s } = mkw(16), m = w.m; go(w, 60); const px = s.mx(m.x), py = s.my(m.y); s.todo.push({ k: 0x7A, x: s.camL + 290, y: py - 60 }); go(w, 1); { const e = s.act.find(q => q.k === 0x7A); e.x = m.x; } const h0 = S.hpN(w); let gone = null;
  go(w, 40, f => { const e = s.act.find(q => q.k === 0x7A); if (!e && gone === null) gone = f; });
  out.push('7A：自機の真上に出て ' + gone + ' f で砕けた、傷 ' + +(h0 - S.hpN(w)).toFixed(3) + '（原作：傷 4）'); }
{ // 78：浮いて漂う。縦の範囲、撃った数、去るまで
  const { w, s } = mkw(16), m = w.m; w.ghost = true; go(w, 60); s.todo.push({ k: 0x78, x: s.camL + 290, y: s.camT + 100 }); go(w, 1); const e = s.act.find(q => q.k === 0x78); let lo = 1e9, hi = -1e9, shots = 0, gone = null; const seen = new Set();
  for (let f = 0; f < 900; f++) { go(w, 1); if (e.hp > 0) { const y = s.my(e.y) - s.camT; lo = Math.min(lo, y); hi = Math.max(hi, y); } else if (gone === null) gone = f; for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); shots++; } }
  out.push('78：画面の縦 ' + lo.toFixed(0) + '〜' + hi.toFixed(0) + ' を漂い、弾 ' + shots + ' 発、' + (gone === null ? '去らない' : gone + ' f で左へ去った') + '（原作：縦 128 のまわり、64 f ごと、640 f のあと去る）'); }
{ // 場面 10 の 60：触れると 1 回だけ傷 20、物は消える、自機は離れる向きへ
  const { w, s } = mkw(10), m = w.m; go(w, 30); const px = s.mx(m.x), py = s.my(m.y); s.todo.push({ k: 96, x: s.camL + 290, y: s.camT + 100 }); go(w, 1); { const e = s.act.find(q => q.k === 96); e.x = m.x + 6 * PX; e.y = m.y; } const h0 = S.hpN(w); let vx = 0, left = null;
  go(w, 60, f => { vx = Math.min(vx, m.vx / (PX * 60)); if (left === null && !s.act.some(q => q.k === 96)) left = f; });
  out.push('場面 10 の 60：触れて傷 ' + +(h0 - S.hpN(w)).toFixed(3) + '、物は ' + (left === null ? '残った' : left + ' f で消えた') + '、自機の横の速さの最小 ' + vx.toFixed(2) + ' px/f（原作：傷 20 を 1 回、物は消える、−1.5 px/f）'); }
{ // 場面 17：砲の初めの待ち、A の 2 段目、砲を壊したあとの飛ぶ弾
  const { w, s } = mkw(17), m = w.m; w.ghost = true; const seen = new Set(), t = []; let fly = [];
  go(w, 700, f => { for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); t.push(f); } });
  const A_ = s.arm; A_.hp = -1; go(w, 2); const a2 = A_.hp, inv = !!A_.hard; A_.hp = -5; go(w, 2); const a3 = A_.hp > 0;
  s.gun.hp = 0; const sp = new Map(), arts = [new Set(), new Set()]; go(w, 700, f => { for (const q of w.shots) if (q.f17 != null) { arts[+(q.f17 > 32)].add(q.art); if (!seen.has(q)) { seen.add(q); fly.push(f); } const v = +(Math.hypot(q.vx, q.vy) / S.PXM / 60).toFixed(3), r = sp.get(q) || []; if (!r.length || r[r.length - 1][1] !== v) r.push([q.f17, v]); sp.set(q, r); } });   /* 飛ぶ弾の段：[変わったフレーム, 速さ px/f] */
  const fg = [...new Set(fly)];
  out.push('場面 17：砲の初めの弾 ' + t[0] + ' f（原作 272 の待ちのあと）、A の 2 段目の耐久力 ' + a2 + '・壊せない ' + (inv && a3) + '、砲を壊したあとの飛ぶ弾 ' + fly.length + ' 発（' + fg.slice(0, 3).join('・') + ' f。原作：200 f ごとに 6 発）、いちばん長く飛んだ 1 発の段 ' + ([...sp.values()].sort((a, b) => b.length - a.length)[0] || []).map(q => q[0] + 'f:' + q[1]).join('→') + '（原作：32 f 止まる → 0.5 → 97 f 目から 5.5）、絵 ' + arts.map(q => [...q].join('・')).join('→') + '（原作：33 f 目から、向きのある弾。検証 509.2）'); if (arts.map(q => [...q].join()).join() !== 'v17fly,v17bolt') process.exitCode = 1; }
console.log(out.join('\n'));
