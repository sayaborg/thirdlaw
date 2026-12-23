// レイノス2 の味方の銃（試作 366。検証 334 章。プ＋実）：1 つの決まり allyGun と行 AGUN。始めの艦の砲台 R33 と、部隊の味方 R28
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const { play, frame, fell } = require('./world.js'), T = VS.kit.l2t, PX = S.PXM;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; fell(w, 'r16'); if (f) f(i); } };
const foeAt = (s, x, y) => { const e = { type: 'l2fly', ext: 1, hb: S.pxBoxes([8 * PX, 8 * PX], 1), x, y, hp: 1e9, hp0: 1e9, age: 0, k7: 100, h: 'gen3b', still: 1 }; s.act.push(e); return e; };
// 1. 艦の砲台：始めから 7 つ（耐久力 200・装甲 44）。敵がいない間は撃たず、向きも変えない。敵を置くと 20 f おきに 2 発ずつ、角は上の 5 つが −424〜−168、下の 2 つが −256〜256
for (const n of [5, 6]) for (const side of [-1, 1]) { const w = play('l2:' + n), s = w.st; w.ghost = 1; const o = s.d.l2.sp.filter(q => q[7] === 'r33'); run(w, 3); s.todo.forEach(t => { t.done = 1; }); s.act = []; for (const a of s.allies) a.hp = 0; s.allies = [];
  const G = s.mine.filter(a => a.h === 'r33'), c = [s.camL + s.vw / 2, s.camT + s.vh / 2]; let idle = 0; run(w, 60, () => { idle += w.shots.filter(q => q.own && q.rec === '0603936C').length; }); const rest = G.every(a => !a.gun);
  const mx = G.reduce((t, a) => t + a.x, 0) / G.length; const foe = foeAt(s, mx + side * 90 * PX, Math.max(...G.map(a => a.y)) + 60 * PX), by = new Map(); const see = G.filter(a => T.l2see(s, a, 0));
  run(w, 130, i => { for (const q of w.shots) if (q.own && q.rec === '0603936C' && !q.seen) { q.seen = 1; const a = G.slice().sort((u, v) => Math.hypot(u.x - q.x, u.y - q.y) - Math.hypot(v.x - q.x, v.y - q.y))[0]; (by.get(i) || by.set(i, []).get(i)).push(a); } });
  const fs = [...by.keys()], gap = fs.slice(1).map((f, k) => f - fs[k]), up = G.filter(a => !(a.par >> 8)), lo = G.filter(a => a.par >> 8), rng = (L, a, b) => L.every(g => !see.includes(g) || (g.gun >= a && g.gun <= b));
  say(G.length === 7 && o.length === 7 && G.every(a => a.hp === 200 && a.ar === 44) && idle === 0 && rest && see.length >= 5 && fs[0] >= 19 && fs[0] <= 21 && gap.length >= 4 && gap.every(d => d === 20) && [...by.values()].every(L => L.length === 2 * see.length) && rng(up, -424, -168) && rng(lo, -256, 256),
    '任務 ' + n + ' の艦の砲台：' + G.length + ' つ（画面の中 ' + see.length + '）、敵なし ' + idle + ' 発、敵を' + (side < 0 ? '左' : '右') + '上に置くと ' + fs.join('・') + ' f 目に ' + [...new Set([...by.values()].map(L => L.length))].join('/') + ' 発（20 f おきに 2 発ずつ）、角 上 ' + up.map(a => a.gun | 0).join('・') + '／下 ' + lo.map(a => a.gun | 0).join('・')); }
// 2. 部隊の味方 R28：縦の差 32 px 未満で前にいる敵へ、水平に 10 px／f、33 f おき、足もとの 19 px 上から。後ろ・縦に遠い敵には撃たない
{ const res = [];
  for (const [dx, dy] of [[60, 0], [60, 31], [60, 33], [-60, 0]]) { const w = play('l2:1'), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const o = s.d.l2.sp.find(q => q[7] === 'r28'), m = w.m, d = s.X(Math.max(o[0], s.d.l2.keys[o[10]]) + 10) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, true); s.todo.forEach(t => { if (t.o !== o) t.done = 1; else t.done = 0; });
    run(w, 2); const a = s.mine.find(q => q.h === 'r28'); if (!a) { res.push(null); continue; } s.act = []; run(w, 160); const e = foeAt(s, a.x + dx * PX, 0), ts = [], ys = new Set(), vs = new Set(); a.ph = 'stand'; a.t = 1e9; e.y = T.l2pt(a) + dy * PX;
    run(w, 140, i => { for (const q of w.shots) if (q.own && q.rec === '06039100' && !q.seen) { q.seen = 1; ts.push(i); ys.add(Math.round((q.y - T.l2pt(a)) / PX)); vs.add([Math.round(q.vx / PX / 60), Math.round(q.vy / PX / 60)].join('/')); } }); res.push([ts.length, ts.slice(1).map((t, k) => t - ts[k]).join('・'), [...ys].join(), [...vs].join()]); }
  say(res.every(Boolean) && res[0][0] >= 4 && res[0][1].split('・').every(v => v === '33') && res[0][2] === '19' && res[0][3] === '10/0' && res[1][0] >= 4 && !res[2][0] && !res[3][0], 'R28 の銃：前 60 px の敵へ間 ' + (res[0] || [])[1] + ' f・足もとの ' + (res[0] || [])[2] + ' px 上・速さ ' + (res[0] || [])[3] + ' px／f、縦の差 31 px ' + (res[1] || [])[0] + ' 発・33 px ' + (res[2] || [])[0] + ' 発、後ろ ' + (res[3] || [])[0] + ' 発'); }
// 3. 敵の砲（設計の見直し 69。検証 342〜344。プ＋実）：砲は 1 f に決まった量ずつ、範囲の中だけを回る。前の向きは画面の枠の外でだけ自機の側へ
const far = n => { const w = play('l2:' + n), s = w.st; w.ghost = 1; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); return { w, s, m: w.m }; };
const put = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
const shotsOf = (w, rec, f) => { for (const q of w.shots) if (!q.own && q.rec === rec && !q.t3) { q.t3 = 1; f(q); } };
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
for (const [n, h, near, out, name] of [[6, 'r16', 120, 280, '大きい敵 R16'], [1, 'r3', 100, 300, '飛ぶ艇 R3']]) { const got = [near, out].map(d => { const { w, s, m } = far(n), o = s.d.l2.sp.find(q => q[7] === h); put(w, s.X(o[0] - 60), s.Y(o[1])); VS.cam(w, true); s.todo.forEach(t => { t.done = t.o !== o; }); let e = null; run(w, 60, () => { e = e || s.act.find(q => q.h === h); return false; }); if (!e) return null;
    m.vx = m.vy = 0; e.face = 1; e.ph = 'pause'; e.t = 1e9; e.nA = 0; const c = s.camL + s.vw / 2; e.x = s.X(c + d); e.y = s.Y(s.camT + s.vh / 2); e.vx = 0; const h0 = m.x < e.x; T.L2H[h](s, w, e); return h0 ? e.face : null; });
  say(got[0] === 1 && got[1] === -1, name + '：自機が後ろにいる時の前の向き、画面の中心から ' + near + ' px で ' + got[0] + '（そのまま）、' + out + ' px で ' + got[1] + '（向き直る）'); }
{ let L = 0, R = 0; const { w, s, m } = far(6), o = s.d.l2.sp.find(q => q[7] === 'r18'); put(w, s.X(o[0]), s.Y(o[1])); VS.cam(w, true); s.todo.forEach(t => { t.done = t.o !== o; });   // R18
  run(w, 900, () => { const e = s.act.find(q => q.h === 'r18'); if (e) put(w, e.x + 60 * PX, e.y); shotsOf(w, '06039330', q => { if (q.vx < 0) L++; else R++; }); });
  say(L >= 5 && R === 0, '任務 6 の 11 機：自機が右にいても左へ ' + L + ' 発、右へ ' + R + ' 発'); }
console.log(ok ? 'OK' : 'NG'); process.exit(ok ? 0 : 1);
