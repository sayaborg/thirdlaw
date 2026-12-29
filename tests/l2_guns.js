// レイノス2 の味方の銃（試作 366。検証 334 章。プ＋実）：1 つの決まり allyGun と行 AGUN。始めの艦の砲台 R33 と、部隊の味方 R28
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const { play, frame, fell } = require('./world.js'), T = VS.kit.l2t, PX = S.gameUnits('l2').px;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; fell(w, 'r16'); if (f) f(i); } };
const foeAt = (s, x, y) => { const e = { type: 'l2fly', ext: 1, hb: S.pxBoxes([8 * PX, 8 * PX], 1), x, y, hp: 1e9, hp0: 1e9, age: 0, k7: 100, h: 'gen3b', still: 1 }; s.act.push(e); return e; };
// 1. 艦の砲台：始めから 7 つ（耐久力 200・装甲 44）。敵がいない間は撃たず、向きも変えない。敵を置くと 20 f おきに 2 発ずつ、角は上の 5 つが −424〜−168、下の 2 つが −256〜256
for (const n of [5, 6]) for (const side of [-1, 1]) { const w = play('l2:' + n), s = w.st; w.ghost = 1; const o = s.d.l2.sp.filter(q => q[7] === 'r33'); run(w, 3); s.todo.forEach(t => { t.done = 1; }); s.act = []; for (const a of s.allies) a.hp = 0; s.allies = [];
  const G = s.mine.filter(a => a.h === 'r33'), c = [s.camL + s.vw / 2, s.camT + s.vh / 2]; let idle = 0; run(w, 60, () => { idle += w.shots.filter(q => q.own && q.rec === '0603936C').length; }); const rest = G.every(a => !a.gun);
  const mx = G.reduce((t, a) => t + a.x, 0) / G.length; const foe = foeAt(s, mx + side * 90 * PX, Math.max(...G.map(a => a.y)) + 60 * PX), by = new Map(); const see = G.filter(a => T.l2see(s, a, 0));
  run(w, 130, i => { for (const q of w.shots) if (q.own && q.rec === '0603936C' && !q.seen) { q.seen = 1; const a = G.slice().sort((u, v) => Math.hypot(u.x - q.x, u.y - q.y) - Math.hypot(v.x - q.x, v.y - q.y))[0]; (by.get(i) || by.set(i, []).get(i)).push(a); } });
  const fs = [...by.keys()], gap = fs.slice(1).map((f, k) => f - fs[k]), up = G.filter(a => !(a.par >> 8)), lo = G.filter(a => a.par >> 8), rng = (L, a, b) => L.every(g => !see.includes(g) || (g.gun >= a && g.gun <= b));
  say(G.length === 7 && o.length === 7 && G.every(a => a.hp === 200 && a.ar === 44) && idle === 0 && rest && see.length >= 5 && fs[0] >= 19 && fs[0] <= 21 && gap.length >= 4 && gap.every(d => d === 20) && [...by.values()].every(L => L.length === 2 * see.length) && rng(up, -424, -168) && rng(lo, -256, 256) && up.every(a => !a.fore) && lo.every(a => a.fore) /* 下の 2 つだけ、地形の手前の絵よりさらに手前（$060A826E） */,
    '任務 ' + n + ' の艦の砲台：' + G.length + ' つ（画面の中 ' + see.length + '）、敵なし ' + idle + ' 発、敵を' + (side < 0 ? '左' : '右') + '上に置くと ' + fs.join('・') + ' f 目に ' + [...new Set([...by.values()].map(L => L.length))].join('/') + ' 発（20 f おきに 2 発ずつ）、角 上 ' + up.map(a => a.gun | 0).join('・') + '／下 ' + lo.map(a => a.gun | 0).join('・')); }
// 2. 部隊の味方 R28：縦の差 32 px 未満で前にいる敵へ、水平に 10 px／f、33 f おき、足もとの 19 px 上から。後ろ・縦に遠い敵には撃たない
{ const res = [];
  for (const [dx, dy] of [[60, 0], [60, 31], [60, 33], [-60, 0]]) { const w = play('l2:1'), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const o = s.d.l2.sp.find(q => q[7] === 'r28'), m = w.m, d = s.X(Math.max(o[0], s.d.l2.keys[o[10]]) + 10) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); s.todo.forEach(t => { if (t.o !== o) t.done = 1; else t.done = 0; });
    run(w, 2); const a = s.mine.find(q => q.h === 'r28'); if (!a) { res.push(null); continue; } s.act = [];
    for (let i = 0; i < 400 && a.ph !== 'land'; i++) run(w, 1);
    if (a.ph !== 'land') throw Error('R28 が接地しない');
    const e = foeAt(s, a.x + dx * PX, 0), ts = [], ys = new Set(), vs = new Set(); a.ph = 'stand'; a.t = 1e9; e.y = a.y + dy * PX;
    run(w, 140, i => { for (const q of w.shots) if (q.own && q.rec === '06039100' && !q.seen) { q.seen = 1; ts.push(i); ys.add(Math.round((q.y - a.y) / PX)); vs.add([Math.round(q.vx / PX / 60), Math.round(q.vy / PX / 60)].join('/')); } }); res.push([ts.length, ts.slice(1).map((t, k) => t - ts[k]).join('・'), [...ys].join(), [...vs].join()]); }
  say(res.every(Boolean) && res[0][0] >= 4 && res[0][1].split('・').every(v => v === '33') && res[0][2] === '19' && res[0][3] === '10/0' && res[1][0] >= 4 && !res[2][0] && !res[3][0], 'R28 の銃：前 60 px の敵へ間 ' + (res[0] || [])[1] + ' f・足もとの ' + (res[0] || [])[2] + ' px 上・速さ ' + (res[0] || [])[3] + ' px／f、縦の差 31 px ' + (res[1] || [])[0] + ' 発・33 px ' + (res[2] || [])[0] + ' 発、後ろ ' + (res[3] || [])[0] + ' 発'); }
// 3. 敵の砲（設計の見直し 69。検証 342〜344。プ＋実）：砲は 1 f に決まった量ずつ、範囲の中だけを回る。前の向きは画面の枠の外でだけ自機の側へ
const far = n => { const w = play('l2:' + n), s = w.st; w.ghost = 1; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); return { w, s, m: w.m }; };
const put = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
const shotsOf = (w, rec, f) => { for (const q of w.shots) if (!q.own && q.rec === rec && !q.t3) { q.t3 = 1; f(q); } };
// QZ の砲の絵のコマ（部品 104 は撃つたびに 3 f、110 は 5 コマを 2 f ずつ・撃つ段のあと 8 f まで）と、本体が倒れたあと部品も芯と一緒に沈むこと（実。検証 483.2 の続き。試作 532）
{ const w = play('l2:7', { enter: false }), s = w.st, seq = { 4: '', 10: '' }; w.ghost = 1; frame(w, {}); for (let f = 0; f < 500; f++) { w.m.hp = w.m.hpMax; frame(w, {}); for (const k in seq) seq[k] += s.qzp[k].fr || 0; }
  const runs = t => (t.match(/(\d)\1*/g) || []).map(q => q[0] + '×' + q.length), a = runs(seq[4]).slice(1, 6).join(' '), g = runs(seq[10]), i = g.findIndex(q => q === '1×2'), j = g.findIndex((q, k) => k > i && q[0] === '0' && +q.slice(2) > 20), n = g.slice(i, j).reduce((t, q) => t + +q.slice(2), 0);
  const p = s.qzp[8], c = s.qzp[0], d0 = p.y - c.y; s.qz.hp = 0; const y0 = c.y; for (let f = 0; f < 60; f++) { p.hp = p.hp0; frame(w, {}); }
  say(a === '1×3 0×7 1×3 0×7 1×3' && g.slice(i, i + 5).join(' ') === '1×2 2×2 3×2 4×2 0×2' && n === 58, 'QZ の砲のコマ：104 は ' + a + '、110 は ' + g.slice(i, i + 5).join(' ') + ' のくり返しで ' + n + ' f（原作 3・7 f、2 f ずつ、58 f）');
  say(c.y < y0 && Math.abs(p.y - c.y - d0) < 1e-6 && !c.hide, 'QZ が倒れたあと、芯が ' + ((y0 - c.y) / S.gameUnits('l2').px).toFixed(0) + ' px 沈み、部品 108 も一緒に沈む'); }
{ const { w, s, m } = far(7), over = []; let n = 0; run(w, 400);   // QZ：芯のまわりを自機が回る。回る量は難しさ 3 の列
  for (let i = 0; i < 1800; i++) { const c = s.qzp[0], a = i / 300 * 2 * Math.PI, was = s.qzp.map(e => e.arm); c.vx = c.vy = 0; put(w, c.x + Math.cos(a) * 110 * PX, c.y + Math.sin(a) * 80 * PX); frame(w, {}); m.hp = m.hpMax;
    s.qzp.forEach((e, k) => { const q = e.qg; if (!q) return; n++; if (e.arm < q.lim[0] || e.arm > q.lim[1] || Math.abs(e.arm - was[k]) > q.turn[2] + 1e-9) over.push(k); }); }
  { const lefts = [5, 9, 11], bad = [], cnt = {}; s.qzp.forEach((e, k) => { if (e.qg && (e.qg.face === -1) !== lefts.includes(k)) bad.push(k); });   // 左が前の 3 つと、110・111 の出る所（検証 350）
    let off = 0; for (let i = 0; i < 900; i++) { const c = s.qzp[0], a = i / 300 * 2 * Math.PI; c.vx = c.vy = 0; put(w, c.x + Math.cos(a) * 110 * PX, c.y + Math.sin(a) * 80 * PX); w.shots = []; frame(w, {}); m.hp = m.hpMax;
      for (const q of w.shots) if (q.rec === '06039434' && !q.t3) { q.t3 = 1; const v = Math.hypot(q.vx, q.vy), ux = q.vx / v, uy = q.vy / v; const e = [10, 11].map(k => s.qzp[k]).sort((g, h) => Math.hypot(g.x - q.x, g.y - q.y) - Math.hypot(h.x - q.x, h.y - q.y))[0], f = e.qg.face || 1, want = e.arm * Math.PI / 512; off = Math.max(off, Math.hypot(ux - f * Math.cos(want), uy + Math.sin(want))); cnt[s.qzp.indexOf(e)] = (cnt[s.qzp.indexOf(e)] || 0) + 1; } }
    say(!bad.length && off < 0.01 && cnt[10] > 20 && cnt[11] > 20, 'QZ の左が前の砲 105・109・111、110・111 の弾 ' + JSON.stringify(cnt) + ' 発は砲の向きのまま（ずれの最大 ' + off.toFixed(4) + '）'); }
  say(n > 20000 && !over.length, 'QZ の部品の砲：自機が 6 周する間、範囲と回る量を外れた拍 ' + over.length + '／' + n); }
{ const R = [-1, 1].map(d => { const { w, s, m } = far(1); s.todo.forEach(t => { t.done = 1; }); const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * PX, 14 * PX], 1), x: m.x, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b); let n = 0, back = 0;   // R11 の部品 111
    run(w, 700, () => { b.x = m.x - d * 300 * PX; b.y = m.y + 60 * PX; b.vx = 0; b.face = 1; b.st = { k: 'wait', t: -5 }; b.hp = 5000; shotsOf(w, '06039178', q => { n++; if (q.vx < 0) back++; }); }); return [n, back]; });
  say(R[0][0] >= 60 && R[0][1] === R[0][0] && R[1][0] === 0, '任務 1 の最後の敵の後ろ向きの砲：自機が後ろで ' + R[0][0] + ' 発（後ろへ ' + R[0][1] + '）、前で ' + R[1][0] + ' 発'); }
{ const c = {}, q = {}, G = T.R11.beam, at = []; let was = 0, k0 = null;   // R11 の背の砲の回る絵（絵の台本 $060A6684・$060A6710）：構えに入ってから 9・7・5 f、撃つ間は 1 f に 1 枚、終わると 1・3・5…15 f で止まる
  for (let i = 0; i < 640; i++) { T.l2cyc(c, G); T.l2spin(q, c, G); if (c.k > 0 && k0 === null) k0 = i; if (q.fr !== was) { at.push(i - k0 + 1); was = q.fr; } }
  const gap = at.map((v, i) => v - (at[i - 1] || 0)), run1 = gap.indexOf(1), slow = gap.lastIndexOf(1);
  say(gap.slice(0, 3).join() === '9,7,5' && slow - run1 >= 148 && gap.slice(slow + 1, slow + 8).join() === '3,5,7,9,11,13,15', 'R11 の背の砲の絵：構え ' + gap.slice(0, 3).join('・') + ' f、撃つ間 1 f おきに ' + (slow - run1 + 1) + ' 枚、止まりぎわ ' + gap.slice(slow + 1, slow + 8).join('・') + ' f'); }
for (const [n, h, near, out, name] of [[6, 'r16', 120, 280, '大きい敵 R16'], [1, 'r3', 100, 300, '飛ぶ艇 R3']]) { const got = [near, out].map(d => { const { w, s, m } = far(n), o = s.d.l2.sp.find(q => q[7] === h); put(w, s.X(o[0] - 60), s.Y(o[1])); VS.cam(w, Infinity); s.todo.forEach(t => { t.done = t.o !== o; }); let e = null; run(w, 60, () => { e = e || s.act.find(q => q.h === h); return false; }); if (!e) return null;
    m.vx = m.vy = 0; e.face = 1; e.ph = 'pause'; e.t = 1e9; e.nA = 0; const c = s.camL + s.vw / 2; e.x = s.X(c + d); e.y = s.Y(s.camT + s.vh / 2); e.vx = 0; const h0 = m.x < e.x; T.L2H[h](s, w, e); return h0 ? e.face : null; });
  say(got[0] === 1 && got[1] === -1, name + '：自機が後ろにいる時の前の向き、画面の中心から ' + near + ' px で ' + got[0] + '（そのまま）、' + out + ' px で ' + got[1] + '（向き直る）'); }
{ let L = 0, R = 0; const { w, s, m } = far(6), o = s.d.l2.sp.find(q => q[7] === 'r18'); put(w, s.X(o[0]), s.Y(o[1])); VS.cam(w, Infinity); s.todo.forEach(t => { t.done = t.o !== o; });   // R18
  run(w, 900, () => { const e = s.act.find(q => q.h === 'r18'); if (e) put(w, e.x + 60 * PX, e.y); shotsOf(w, '06039330', q => { if (q.vx < 0) L++; else R++; }); });
  say(L >= 5 && R === 0, '任務 6 の 11 機：自機が右にいても左へ ' + L + ' 発、右へ ' + R + ' 発'); }
{ // R11（検証 428。試作 467）：行 A の遠い時は自機を通りすぎて反対側 176±16 px で終わる。部品 110 が撃つ高さは部品から 50 px 上まで。110・111 のねらいは撃っている間だけ書きかわる
  const P = S.gameUnits('l2').px, set = dx => { const w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = 1; VS.kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; }); const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x - dx * P, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b); return { w, m, b }; };
  const end = [560, -560].map(dx => { const { w, m, b } = set(dx); for (let f = 0; f < 400; f++) { frame(w, {}); if (b.st && b.st.k === 'stop') return Math.round((m.x - b.x) / P * Math.sign(dx)); } return null; });
  const hit = [120, 60, -40, -60].map(dy => { const { w, m, b } = set(-300); frame(w, {}); const p = b.parts[1]; let n = 0, lead = null, a0 = 0; for (let f = 0; f < 420; f++) { m.x = p.x + 300 * b.face * P; m.y = p.y - dy * P; m.vx = m.vy = 0; const c = b.gc[1].k; frame(w, {}); if (lead === null && b.gc[1].k > 22) lead = Math.round(a0); a0 = p.arm; if (b.gc[1].k > 22) n++; } return [n > 0, lead]; });
  say(end.every(v => v <= -160 && v >= -192) && hit.map(q => +q[0]).join('') === '1110' && hit.slice(0, 3).every(q => q[1] === 0), 'R11：遠い時の行 A は反対側 ' + end.join('・') + ' px で終わる（原作 −172）、110 が撃つのは自機が部品の 120・60 px 下と 40 px 上（60 px 上では撃たない）：' + hit.map(q => +q[0]).join('・') + '、撃ち始めの砲の向き ' + hit.slice(0, 3).map(q => q[1]).join('・') + '（前のねらい 0 のまま）'); }
console.log(ok ? 'OK' : 'NG'); // 4. 艇の銃口は体の傾きで回り、弾は腕の向きへ飛ぶ（検証 441.1。プ＋実）。強い機体の基準の点は足もとの 35 px 上（441.2。プ＋実）
{ const { w, s, m } = far(2); run(w, 1); s.act = []; w.enemies.length = 0; const tilts = [], pts = new Set();
  const b = { type: 'l2fly', ext: 1, h: 'r3', par: 0, hp: 5e6, hp0: 5e6, hb: S.pxBoxes([22 * PX, 14 * PX], 1), x: m.x + 200 * PX, y: m.y + 100 * PX, hy: m.y + 100 * PX, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, hung: 0, hv: 0 }; s.act.push(b); w.enemies.push(b); let was = 0, step = 0, off = 0, n = 0;
  run(w, 1500, () => { const t = b.tilt || 0; step = Math.max(step, Math.abs(t - was)); was = t; tilts.push(t); shotsOf(w, '06039128', q => { n++; const a = t * Math.PI / 512, fx = (q.x - q.vx / 60 - b.x) / PX * b.face, dn = (b.y - q.y + q.vy / 60) / PX; off = Math.max(off, Math.hypot(fx - 40 * Math.cos(a) + 18 * Math.sin(a), dn - 40 * Math.sin(a) - 18 * Math.cos(a))); }); });
  say(n > 5 && off < 12 && step <= 1 && Math.max(...tilts.map(Math.abs)) === 56, '艇：傾きの最大 ' + Math.max(...tilts.map(Math.abs)) + '（原作 56）・1 f に ' + step + '、' + n + ' 発の銃口と体の傾きで回した (40, 18) の差は最大 ' + off.toFixed(1) + ' px'); }
{ const w = play('l2:4'), s = w.st, up = [], foot = q => Math.min(...q.feet.map(f => f.y)); w.ghost = 1; const inp = { mx: 1 };
  for (let i = 0; i < 6000 && up.length < 60; i++) { const m = w.m; inp.aimX = m.x + 10; inp.aimY = m.y; inp.jump = i % 90 < 20; frame(w, inp); m.hp = m.hpMax; shotsOf(w, '06039218', q => { if (Math.abs(q.vy) > Math.abs(q.vx) * 0.1) return; const e = w.enemies.filter(g => g.w && g.ph === 'fire' /* 撃っている機体（そばを飛ぶ別の敵の足から測らない） */).sort((g, h) => Math.hypot(g.x - q.x, g.y - q.y) - Math.hypot(h.x - q.x, h.y - q.y))[0]; if (e) up.push((q.y - foot(e.w.m)) / PX); }); }
  say(up.length >= 20 && Math.min(...up) > 17 && Math.max(...up) < 32, '強い機体の弾：ほぼ水平の ' + up.length + ' 発は足もとの ' + Math.min(...up).toFixed(0) + '〜' + Math.max(...up).toFixed(0) + ' px 上から（原作 21〜28）'); }
// 5. 試合の相手の位置は足もと（物理の体の低い方の足）で、ほぼ水平の弾は行の root から出る（検証 443・444。プ＋実）：[人目, 記録か物, 上の範囲 px]。4 人目の msl は、立つ間 21〜23、速い移動の間は付け根が 3 px 低い（ARMROOT。l2armroot.py）。5 人目の下の端 21 も速い移動の間の物（付け根 22 px、銃口はその 1 px 下）。幅 1.5 px は、銃口が 12 px 先にあって傾き 0.12 までを水平と数える分。原作の範囲は地上の段で測った物なので、噴いて上がる・宙に居る・下りる段と、そのあと 10 f の弾は数えない（5 人目の弾は 1 発が 10 f 続けて同じ所から出る）（設計の見直し 139）
const AIRPH = ['thrust', 'rise', 'hover', 'fall'];
// 近距離では頭上の砲が下を向く。通常の8通りに、長く走って距離を取る場合も加える。
// 着地や壁の手前で体が深く沈んだ間に撃つ弾もあるので、1 発ずつでなく割合で見る（SHOTS 発のうち 9 割が原作の範囲）。続けて撃つ弾は同じ姿勢なので、1 秒に 1 発だけ数える
const SHOTS = 80, runs = Array.from({ length: 8 }, (_, i) => ({ seed: i * 97, period: 128 }));
runs.push({ seed: 0, period: 512 });
for (const [r, rec, lo, hi] of [[2, '06039218', 20, 29], [4, 'msl', 18, 23], [4, '06039268', 52, 55], [5, '06039290', 21, 26]]) {
  const up = [];
  let off = 0, muzzle = 0;
  for (const { seed, period } of runs) {
    if (up.length >= SHOTS) break;
    const w = play('l2:3', { enter: false }), s = w.st, seen = new Set();
    w.ghost = 1;
    s.round = r - 1;
    s.seed += seed;
    let high = 0, last = -60;
    for (let i = 0; i < 6000 && up.length < SHOTS; i++) {
      const m = w.m;
      frame(w, { mx: Math.floor(i / period) % 2 ? 1 : -1, aimX: m.x + 10, aimY: m.y });
      m.hp = m.hpMax;
      const e = s.foe;
      if (!e?.w) continue;
      const body = e.w.m, sup = body.dbg.sup;
      high = AIRPH.includes(e.plan.ph) || S.inAir(body) ? 10 : high - 1;
      const on = body.feet.filter(S.onLeg);
      const foot = Math.min(...(on.length ? on : body.feet).map(q => q.y));
      if (sup) off = Math.max(off, Math.abs(e.y - foot) / PX);
      for (const q of w.shots.concat(w.enemies)) {
        if (q.own || q === e || seen.has(q)) continue;
        seen.add(q);
        if (high < 0 && i - last >= 60 && (q.rec || q.h) === rec && sup && Math.abs(q.vy) < Math.abs(q.vx) * 0.12) {
          const h = (q.y - e.y) / PX;
          up.push(h); last = i;
          if (rec === 'msl') {
            const angle = e.arm * 2 * Math.PI / 1024, fast = ['dash', 'slide'].includes(e.plan.ph);
            const pivot = h + 16 * Math.sin(angle) + 4 * Math.cos(angle);
            muzzle = Math.max(muzzle, Math.abs(pivot - (fast ? 23 : 26)));
          }
        }
      }
    }
  }
  const min = Math.min(...up), max = Math.max(...up), fit = up.filter(h => h >= lo - 1.5 && h <= hi + 1.5).length;
  if (rec === 'msl') say(muzzle < 1e-7, `4 人目の腕の付け根と原作の高さの差は最大 ${muzzle.toFixed(3)} px`);
  const msg = up.length ? `足もとの ${min.toFixed(0)}〜${max.toFixed(0)} px 上から` : '発射位置を測れず';
  say(up.length >= 3 && off < 0.01 && fit >= up.length * 0.9,
    `試合の ${r} 人目：位置と足の差 ${off.toFixed(2)} px、水平の ${rec} は ${up.length} 発、${msg}、原作の範囲 ${lo}〜${hi} に ${fit} 発`);
}
process.exit(ok ? 0 : 1);
