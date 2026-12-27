// レイノスの武器（検証 321。試作 357）を、遊びと同じ道（面 t:flat の世界）で確かめる。node tests/leynos_weapons.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.LY_PX, V = 60 * PX, BIG = 1e9; let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const mk = id => { const w = play('t:flat'), m = w.m; w.ghost = 1; w.enemies.length = 0; m.wv = S.leynosArms([id]); S.setGame(w, 'l'); for (let f = 0; f < 60; f++) frame(w, { mx: 0, aimX: m.x + 50, aimY: m.y }); return { w, m, u: S.kitJ(m) / w.enJ }; };   // u：威力 1 が敵の耐久いくつ分か
const put = (w, x, y, hw = 12, hh = 12) => { const e = { type: 'fly', ext: 1, hp: BIG, hp0: BIG, hb: S.pxBoxes([hw * PX, hh * PX], 1), x, y, ly: 1 }; w.enemies.push(e); return e; };
const go = (w, inp) => { const m = w.m, fr = S.frame(m); frame(w, Object.assign({ mx: 0, aimX: m.x + 50, aimY: fr.sho[1] }, inp)); };
const lost = (e, u) => Math.round((BIG - e.hp) / u * 10) / 10;
for (const [id, nm, last, next] of [[1, 'LG-GUN', 152, 202], [2, 'HG-GUN', 209, 259]]) {   // 弾倉 20 発、最後の 1 発から 50 f
  const { w } = mk(id), at = []; let seen = new Set(); for (let f = 0; f < 300; f++) { go(w, { fire: true }); for (const s of w.shots) if (!seen.has(s)) { seen.add(s); at.push(f); } }
  const t = at.map(v => v - at[0]); say(t[19] === last && t[20] === next, nm + '：20 発目 ' + t[19] + ' f、次 ' + t[20] + ' f（原作 ' + last + '・' + next + '）'); }
for (const [id, nm, pw] of [[11, 'E-AS', 1], [12, 'E-CN', 2]]) {   // 並んだ的の両方に入り、消えない。24 px ごとに威力 1 回分。続けて撃てる
  const { w, m, u } = mk(id), y = S.frame(m).muz[1], a = put(w, m.x + 60 * PX, y), b = put(w, m.x + 110 * PX, y), c = put(w, m.x + 220 * PX, y, 48); go(w, { fire: true }); const s = w.shots[0]; for (let f = 0; f < 60; f++) go(w, {});
  const [p, q, r] = [a, b, c].map(e => lost(e, u) / pw), k = mk(id), seen = new Set(); for (let f = 0; f < 240; f++) { go(k.w, { fire: true }); k.w.shots.forEach(x => seen.add(x)); }
  say(p >= 1 && p <= 2 && q >= 1 && q <= 2 && Math.abs(r - 4) <= 1 && w.shots.includes(s) && seen.size === 30 && k.m.wv.n[0] === S.LWPN.n[k.m.wv.slots[0]] - 30, nm + '：幅 24 px の的 2 つに ' + p + '・' + q + ' 回、幅 96 px に ' + r + ' 回（原作 1・1・4）、240 f で ' + seen.size + ' 発（込め直しの間なし）'); }
for (const id of [11, 12]) {   // 光は敵を突き抜け、地形で止まる（K の決定 2026-12-28。原作は地形も抜ける）
  const { w, m, u } = mk(id), y = S.frame(m).muz[1], x = m.x + 110 * PX; S.setSolids([[-1e4, 1e4, 0, -50], [x, x + 16 * PX, y + 40 * PX, 0]]); const a = put(w, m.x + 60 * PX, y), b = put(w, x + 60 * PX, y); go(w, { fire: true }); const s = w.shots[0]; for (let f = 0; f < 60; f++) go(w, {});
  say(lost(a, u) >= S.LWPN.pw[id] && b.hp === BIG && !w.shots.includes(s) && Math.abs(s.x - x) <= S.LWPN.v[id] * PX, S.LWPN.name[id] + '：壁の手前の的に ' + lost(a, u) + '、壁の向こうの的に ' + lost(b, u) + '。壁の面から ' + ((s.x - x) / PX).toFixed(1) + ' px で消える'); }
for (const id of [3, 4]) {   // 散弾：真下では 2 発
  const n = [[50, 0], [0, -50]].map(d => { const { w, m } = mk(id); for (let f = 0; f < 90; f++) go(w, { aimX: S.frame(m).sho[0] + d[0], aimY: S.frame(m).sho[1] + d[1] }); w.shots.length = 0; const a0 = m.aim; S.step(w, { fire: true, aimX: S.frame(m).sho[0] + d[0], aimY: S.frame(m).sho[1] + d[1] }, 1 / 240); return [w.shots.length, Math.round(a0 * 1800 / Math.PI) / 10]; });
  say(n[0][0] === 3 && n[1][0] === 2, S.LWPN.name[id] + '：前へ ' + n[0][0] + ' 発、真下へ ' + n[1][0] + ' 発（原作 3・2。角 ' + n[1][1] + '）'); }
{ // 反動は、出た弾の運動量の合計と同じ（砲が受け取る速さ × 砲の重さ）
  const out = [1, 3, 5, 12].map(id => { const { w, m } = mk(id); for (let f = 0; f < 60; f++) go(w, {}); const r0 = m.rcv; S.step(w, { fire: true, aimX: m.x + 50, aimY: S.frame(m).sho[1] }, 1e-6); const J = (m.rcv - r0) * m.P.gunM, p = w.shots.reduce((q, s) => q + (s.p != null ? s.p : id === 5 ? S.LWPN.glMass * S.LWPN.v[5] * V : 0), 0); return [S.LWPN.name[id], J, p, id === 12 ? J === 0 : J > 1 && Math.abs(J - p) < 0.02 * p]; });
  say(out.every(q => q[3]), '反動と弾の運動量（N·s）：' + out.map(q => q[0] + ' ' + q[1].toFixed(0) + '・' + q[2].toFixed(0)).join('、')); }
{ // GL：地形では爆発が 3 つ、16 px おき、1 f に 1 つずつ。敵に当たると 1 つ
  const { w, m, u } = mk(5), y0 = m.y; go(w, { fire: true }); let b = []; for (let f = 0; f < 400 && !b.length; f++) { go(w, {}); b = w.blasts.slice(); }
  const d = b.slice(1).map((q, i) => Math.round((q.x - b[i].x) / PX) + '/' + (q.c - q.t - b[i].c + b[i].t)); const e = put(w, b[0].x, b[0].y, 6, 24); for (let f = 0; f < 60; f++) go(w, {});
  const k = mk(5), t = put(k.w, k.m.x + 40 * PX, S.frame(k.m).muz[1], 12, 40); go(k.w, { fire: true }); let h = 0; for (let f = 0; f < 90; f++) { go(k.w, {}); h = Math.max(h, k.w.blasts.length); }
  say(b.length === 3 && Math.abs(lost(e, u) - 4) <= 1 && h === 1, 'GL：地形の爆発 ' + b.length + ' つ（間 px／f：' + d.join('・') + '）、的 1 つに ' + lost(e, u) + '（原作 3 つ・4）、敵に当たった時 ' + h + ' つ'); }
{ // D-D：縦と横を別々に減らす。止まって 9〜15 f で子が 4 つ。子は揺れて落ち、16 f に 1 回、威力 2
  const run = (up, ox = 0, lo = 0) => { const { w, m, u } = mk(13), H = [[50, 0], [50, 50]][up]; S.setSolids([[-1e4, 1e4, 0, -50]]); for (let f = 0; f < 60; f++) go(w, { aimX: S.frame(m).sho[0] + H[0], aimY: S.frame(m).sho[1] + H[1] }); const mz = S.frame(m).muz; go(w, { fire: true, aimX: S.frame(m).sho[0] + H[0], aimY: S.frame(m).sho[1] + H[1] });
    const s = w.shots[0], [x0, y0] = mz; let f = 0, st = 0; while (w.shots.includes(s) && f < 200) { go(w, {}); f++; if (s.stop && !st) st = f; } const dx = (s.x - x0) / PX, dy = (s.y - y0) / PX, kids = w.shots.slice(), c0 = kids.map(q => q.x), e = put(w, s.x + ox * PX, s.y - 12 * PX), tr = []; let n = 0; if (lo) S.setSolids([[-1e4, s.x - 60 * PX, 0, -50], [s.x - 60 * PX, s.x + 60 * PX, s.y - lo * PX, -50]]);   // lo：止まった所から床までの px（原作で測った所は低かった）
   
    while (w.shots.some(q => kids.includes(q)) && n < 700) { go(w, {}); n++; if (n <= 60) tr.push((kids[0].x - c0[0]) / PX); } return { st, gap: f - st, dx, dy, n: kids.length, hit: lost(e, u), fall: n, sway: Math.max(...tr) - Math.min(...tr) }; };
  const a = run(0), b = run(1), hs = [-24, -12, 0, 12, 24].map(x => run(0, x, 15).hit), lf = run(0, 0, 15).fall, show = q => '止まる ' + q.st + ' f（横 ' + q.dx.toFixed(0) + '・縦 ' + q.dy.toFixed(0) + ' px）、' + q.gap + ' f あとに子 ' + q.n + ' つ、地形まで ' + q.fall + ' f、横の揺れ ' + q.sway.toFixed(0) + ' px';
  say(Math.abs(a.st - 33) <= 2 && Math.abs(a.dx - 101) <= 4 && a.gap >= 8 && a.gap <= 15 && a.n === 4 && Math.max(...hs) === 8 && hs.filter(h => h >= 4).length >= 3 && lf <= 56 && a.fall < 700, 'D-D 水平：' + show(a) + '、24 px の的へ（床まで 15 px・' + lf + ' f で消える。的を横に −24〜＋24 px）' + hs.join('・') + '（原作 33 f・101 px・9〜15 f・4 つ・置いた所で 4〜8）');
  say(Math.abs(b.st - 25) <= 2 && Math.abs(b.dx - 52) <= 4 && Math.abs(b.dy - 52) <= 4 && b.n === 4, 'D-D 45 度：' + show(b) + '（原作 25 f・52・52 px）'); }
// 弾の数（検証 321.1。K の決定 2026-12-22。試作 361）：3 番から先は撃ち切り。1・2 番は 20 発ごとに込め直す。ミッションの始めで満タン、中の場面へは残りを持ち越す
{ const fired = id => { const { w, m } = mk(id); let n = 0, last = 0; w.shots.length = 0; for (let f = 0; f < 60 * 45; f++) { const c = m.wv.n[0]; frame(w, { fire: true, aimX: m.x + 100, aimY: m.y + 20 }); if (m.wv.n[0] !== c) { n++; last = f; } w.shots.length = 0; } return [n, m.wv.n[0]]; };
  const a = fired(3), b = fired(6), c = fired(1);
  say(a.join() === '60,0' && b.join() === '45,0' && c[0] > 100, '弾の数：25-SC ' + a[0] + ' 回（原作 60）、MGL ' + b[0] + ' 回（原作 45）で撃ち切り、LG-GUN は 45 秒で ' + c[0] + ' 発（込め直して撃ち続ける）'); }
{ const { play: P2, GM } = require('./world.js'); const w1 = P2('l:4a'); w1.m.wv.n[1] = 7; const w2 = P2('l:4b', { keep: true }), n2 = w2.m.wv.n[1], w3 = P2('l:5', { keep: true });
  say(n2 === 7 && w3.m.wv.n[1] === 60, '弾の持ち越し：4 面目の次の場面で ' + n2 + '（残り 7 のまま）、5 面目の始めで ' + w3.m.wv.n[1] + '（満タン 60）'); }
console.log(bad ? 'NG' : 'ok');
