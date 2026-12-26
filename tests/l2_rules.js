// レイノス2 の決まりの小さな試験（試作 241・242）：傷の式と装甲、爆発の点、罰点と逃げる本体、任務 6 の腕、試合の 2 人目の組の間、R1 の撃つ間、R1 の別種の動き、味方の部隊（試作 243）、宇宙の大きい敵（試作 244）、68 機の耐久力と DP・人型の会話（試作 245）、R15 の拍・任務 2 の区域の入れかわり（試作 247）、R28 の強い着地・R21 の会話 13 の印（試作 248）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const { play, frame } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
const T = VS.kit.l2t, P = S.gameUnits('l2').px;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f, k = 1) => { const m = w.m; for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60 / k); VS.cam(w); VS.step(w, 1 / 60 / k); } m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };
const mk = n => { const w = play(VS.id(n), { enter: false }), s = w.st; return { w, s }; };
// 1. 車の装甲（検証 29.2 の例）：威力 233 の種類 0 は ほかの車 14・先頭 7、威力 3966 は 276・184
{ const f = (pw, a) => S.armDmg(pw, 0, T.L2AR.en[a]); const got = [f(233, 29), f(233, 28), f(3966, 29), f(3966, 28)];
  say(got.join() === '14,7,276,184', '車の装甲：威力 233 → 小さい車 ' + got[0] + '・先頭 ' + got[1] + '、威力 3966 → ' + got[2] + '・' + got[3] + '（原作 14・7・276・184）'); }
// 2. 爆発の点（検証 27.1）：自機の形の右の端から、点の間 br の手前 0.5 px なら当たり、0.5 px 外なら外れ（〔訂正 設計の見直し 62〕前は原作の箱の半幅 8 px からの距離で見ていた）
{ const { w, s } = mk(21); w.ghost = 0; const m = w.m, res = []; const edgeOf = up => { let e = 0; while (S.bodyHit(m, m.P, m.x + e, m.y - up * P)) e += 0.01; return e; };
  for (const [br, dx] of [[16, 0], [16, 15.5], [16, 16.5], [8, 7.5], [8, 8.5]]) { const edge = Math.max(edgeOf(0), edgeOf(br), edgeOf(2 * br)), hp = m.hp = m.hpMax, e = (w.safe = null, 0) || { x: m.x + (dx ? edge : 0) + dx * P, y: m.y - br * P, hp: 1 }; T.l2blast(e, 1000, { len: 2, br, pt: 2 }); T.blastStep(s, w, e); res.push(m.hp < hp ? 1 : 0); }
  say(res.join('') === '11010', '爆発の点：間 16 で体の端から −・15.5・16.5 px ＝ ' + res.slice(0, 3).join('') + '、間 8 で 7.5・8.5 px ＝ ' + res.slice(3).join('') + '（決まり 110・10）'); }
// 3. 逃げる本体と罰点（検証 30・32・38 章）：画面の中心から横 1000 px より遠い $060A0158 の物（緑の艇が落とす物。〔試作 327〕前は $060A0060。検証 279.2）は消えて罰点 ＋1000。任務 4 の大きい車は罰点が 6500 をこえると毎 f 1 減る
{ const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); const c = [s.camL + s.vw / 2, s.camT + s.vh / 2];
  const far = { h: 'r4b', x: s.X(c[0] + 1001), y: s.Y(c[1]), hp: 10, hp0: 10, age: 0, k7: 100, still: 1 }, near = { h: 'r4b', x: s.X(c[0] + 999), y: s.Y(c[1]), hp: 10, hp0: 10, age: 0, k7: 100, still: 1 };
  s.act.push(far, near); run(w, 1); const dp1 = s.pen;
  say(far.fled && !near.fled && dp1 === 1000, '逃げる本体：中心から 1001 px は消えた ' + !!far.fled + '、999 px は残った ' + !near.fled + '、罰点 ' + dp1 + '（原作 1000）');
  const P0 = w.m.x; w.m.x = s.X(3300); for (const f of w.m.feet) f.x += w.m.x - P0; run(w, 2); const big = s.cars && s.cars.find(q => q.role === 'big');
  if (!big) say(false, '補給部隊が出なかった'); else { s.pen = 6501; const h0 = big.hp; run(w, 10); const h1 = big.hp; s.pen = 6500; run(w, 10);
    say(h0 - h1 === 10 && big.hp === h1, '大きい車：罰点 6501 で 10 f に ' + (h0 - h1) + ' 減った、6500 では ' + (h1 - big.hp) + '（原作 1 ずつ・0）');
    // 〔試作 298〕負けは大きい車だけ（検証 176・177）：小さい車が壊れても罰点 ＋1700 だけ。大きい車の耐久 400 未満で会話 1・罰点 ＋300、200 未満で会話 2・＋1、壊れると会話 3 のあと負け
    s.pen = 0; const small = s.cars.find(q => q.role === '' && q.dp === 1700); small.hp = 0; run(w, 2); const r1 = [s.result || '', s.pen];
    big.hp = 399; run(w, 1); const r2 = [s.tk, s.pen]; big.hp = 199; run(w, 1); const r3 = [s.tk, s.pen]; big.hp = 0; run(w, 1); const r4 = [s.tk, s.result];
    say(r1[0] === '' && r1[1] === 1700 && r2.join() === '1,2000' && r3.join() === '2,2001' && r4.join() === '3,fail', '任務 4 の負け：小さい車が壊れて 結果「' + r1[0] + '」・罰点 ' + r1[1] + '、大きい車 399 で会話 ' + r2[0] + '・罰点 ' + r2[1] + '、199 で ' + r3.join('・') + '、0 で会話 ' + r4[0] + '・' + r4[1] + '（原作 負けない・1700、1・2000、2・2001、3・負け）'); } }
// 4. 任務 6 の腕 3 本（検証 29.1）：出た所のずれ、待ち、段 1・段 2 の動きの合計
{ const { w, s } = mk(26); w.ghost = 1; const sp = s.d.l2.sp, res = [];
  for (const h of Object.keys(T.R22.arm)) { const o = sp.find(q => q[7] === h); if (!o) { res.push(h + ' 無し'); continue; } }
  VS.kit.l2t.l2free(s, 1); const o0 = sp.find(q => q[7] === 'r22'), P0 = w.m.x,   /* 限界は開けて運ぶ（試験の操作） */ dx = s.X(o0[0] - 150) - P0; w.m.x += dx; w.m.y = s.Y(o0[1]); for (const f of w.m.feet) { f.x += dx; f.y = w.m.y; } VS.cam(w, Infinity); s.seq[1] = { i: 0, f: 0 };   /* 最後の演出の道だけ動かす */ s.todo.forEach(t => { if (!Object.keys(T.R22.arm).includes(t.o[7]) && t.o[7] !== 'r22') t.done = 1; });
  run(w, 2); const arms = s.act.filter(e => T.R22.arm[e.h]), at0 = new Map(arms.map(e => [e, [e.x, e.y]]));
  const cut = s.cut22; run(w, 700, () => { w.m.x = s.X(o0[0] - 150); });
  for (const e of arms) { const q = T.R22.arm[e.h], ex = q.v1[0] * q.n1 + q.v2[0] * q.n2, ey = -(q.v1[1] * q.n1 + q.v2[1] * q.n2), a = at0.get(e); res.push([e.h, ((e.x - a[0]) / P).toFixed(2), ((e.y - a[1]) / P).toFixed(2), ex.toFixed(2), ey.toFixed(2)]); }
  say(cut > 0 && arms.length === 3 && res.every(r => Array.isArray(r) && Math.abs(r[1] - r[3]) < 0.02 && Math.abs(r[2] - r[4]) < 0.02), '任務 6 の腕（動いた横・縦 px／原作）：' + res.map(r => Array.isArray(r) ? r[0] + ' ' + r[1] + '・' + r[2] + '／' + r[3] + '・' + r[4] : r).join('、') + '、演出の始め ' + (cut > 0)); }
// 5. 試合の 2 人目の組の間（検証 31・230 章。〔試作 340〕足の段 HUM.d2）：撃つ 70（難しさ 3。検証 332.3。〔試作 365〕前は難しさ 2 の 60 で固定） → 待つ（速く 53〜180＋止まる 11）と歩く（60〜240）を交互に。跳ぶと、歩きからは着地のあとすぐ撃つ、速くからは速くに戻る
{ const { w, s } = mk(23); w.ghost = 1; s.round = 1; const seq = []; let cur = null, len = 0;
  run(w, 60 * 80, () => { const e = s.foe, q = e && e.plan; if (!q) return; e.hp = e.hp0; if (q.ph !== cur) { if (cur) seq.push([cur, len]); cur = q.ph; len = 0; } len++; });
  const segs = []; let g = null; for (const [p, n] of seq) { if (p === 'burst') { if (g) segs.push(g); g = []; segs.push([[p, n]]); } else if (g && p !== 'pick') g.push([p, n]); }   // 選ぶ 1 拍（原作 $060A4714 も 1 f）は数えない。撃っている間に足場から外れて落ちた組（fall で始まる）は、間の選び方ではないので見ない（設計の見直し 56）。歩く・速くの途中で足場から外れて落ちた組（跳ばずに fall）も、長さは見ない（設計の見直し 59）
  const body = segs.filter(x => x[0][0] !== 'burst' && x[0][0] !== 'fall'), bursts = segs.filter((x, i) => x[0][0] === 'burst' && !(segs[i + 1] && segs[i + 1][0][0] === 'fall')).slice(0, -1);
  const plain = body.filter(x => !x.some(p => p[0] === 'crouch' || p[0] === 'fall')), hopped = body.filter(x => x.some(p => p[0] === 'crouch'));
  const firstOf = body.map(x => x[0][0]), altOk = firstOf.every((p, i) => p === firstOf[0] ? i % 2 === 0 : i % 2 === 1);
  const plainOk = plain.every(x => x[0][0] === 'dash' ? x.length === 2 && x[0][1] >= 53 && x[0][1] <= 180 && x[1][0] === 'stop' && x[1][1] === 11 : x.length === 1 && x[0][1] % 60 === 0 && x[0][1] <= 240);
  const hopOk = hopped.every(x => { const l = x.findIndex(p => p[0] === 'land'); return l > 0 && (x[0][0] === 'walk' ? l === x.length - 1 : x[l + 1] && x[l + 1][0] === 'dash'); });
  say(altOk && plainOk && hopOk && bursts.every(x => x[0][1] === T.GLT.r2.shoot[2]) && body.length >= 6 && hopped.length >= 1,
    '試合の 2 人目の組の間：' + body.slice(0, 8).map(x => x.map(p => p[0] + ' ' + p[1]).join('→')).join('｜') + '（跳んだ組 ' + hopped.length + '／' + body.length + '）'); }
// 6. R1 の撃つ間（検証 36.1）：腕は 1 f に 12/1024 周まで回り、前から ±168/1024 周に収まる。1 発ごとの間は GL 3 で 48＋3 f
//  〔段階 5〕R1 だけを出す（置き場の組 s.zn も済みに）。R1 は自機を通りこして左へ走り、画面の外では撃たないので 20 秒の数は 4。前の 6 発以上は、出ていた味方 R27・R28 の動きと乱数による偶然だった。数は 3 以上（組の間を 2 つ見る）にした
{ const { w, s } = mk(21); w.ghost = 1; const m = w.m, o = s.d.l2.sp.find(q => q[7] === 'r1' && !q[9]), dx = s.X(o[0] - 120) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); VS.cam(w, Infinity); for (const L of Object.values(s.zn.byG)) for (const t of L) if (t.o !== o) t.done = 1;   // R1 だけを出す（置き場の組 s.zn の行も済みに。前は s.todo だけで、任務 1 の味方 R27・R28 が出て R1 を撃ち、乱数も使っていた。段階 5 で味方の動きが変わり R1 が倒された）
  let e = null, prev = null, dmax = 0, amax = 0; const ts = [];
  run(w, 60 * 20, i => { e = e || s.act.find(q => q.k7 === 51); if (!e || e.arm == null) return; if (prev != null) dmax = Math.max(dmax, Math.abs(e.arm - prev)); prev = e.arm; amax = Math.max(amax, Math.abs(e.arm)); for (const q of w.shots) if (!q.own && !q.r1) { q.r1 = 1; ts.push(i); } });
  const gaps = ts.slice(1).map((t, k) => t - ts[k]), burst = gaps.filter(g => g < 100);
  say(ts.length >= 3 && dmax <= 12 + 1e-9 && amax <= 168 + 1e-9 && burst.length > 0 && burst.every(g => g === 51), 'R1 の撃つ間：20 秒で ' + ts.length + ' 発、腕の 1 f の回りの最大 ' + dmax.toFixed(1) + '/1024（12 まで）、前からの最大 ' + amax.toFixed(0) + '/1024（168 まで）、組の中の間 ' + burst.join('・') + ' f（GL 3：48＋3）'); }
// 7. R1 の別種（検証 37.1）：走る (乱数&127)＋53 f と歩く ((乱数&3)＋1)×60 f を交互に（跳んで切れた所は数えない）。走ったあとは減速 slide（機体の物理のブレーキ）→ 止まりぎわ stop 11 f（検証 233。試作 311）。〔訂正 試作 313〕別種も 11 f（試作 312 の 11＋5 は誤り。検証 236.1）
{ const { w, s } = mk(21); w.ghost = 1; s.gl = 4; const m = w.m, o = s.d.l2.sp.find(q => q[7] === 'r1' && !q[9]), dx = s.X(o[0] - 150) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); VS.cam(w, Infinity);
  let e = null, cur = null, len = 0, pt = 0, fell = 0; const seq = [];   // 体で転んで起きる間は、段の数えも止まる（そこは長さに数えない）
  run(w, 60 * 40, () => { e = e || s.act.find(q => q.k7 === 51); if (!e) return; e.hp = e.hp0; if (e.ph !== cur) { if (cur) seq.push([cur, len, e.ph]); cur = e.ph; len = 0; pt = NaN; } if ((cur === 'walk' || cur === 'run') && e.pt === pt) fell++; else len++; pt = e.pt; });
  const full = seq.filter((q, i) => (q[0] === 'walk' && (q[2] === 'walk' || q[2] === 'run')) || (q[0] === 'run' && q[2] === 'slide' && !(i > 0 && seq[i - 1][0] === 'rfall'))), stops = seq.filter(q => q[0] === 'stop'), moves = seq.filter(q => q[0] === 'walk' || q[0] === 'run').map(q => q[0]);
  const alt = moves.every((k, i) => i === 0 || k !== moves[i - 1] || seq.some(q => q[0] === 'jset' || q[0] === 'rset'));
  say(full.length >= 3 && full.every(q => q[0] === 'run' ? q[1] >= 53 && q[1] <= 180 : q[1] % 60 === 0 && q[1] >= 60 && q[1] <= 240) && alt && stops.length > 0 && stops.every(q => q[1] === 11), 'R1 の別種：' + seq.map(q => q[0] + ' ' + q[1]).join('・') + ' f、転んで数えの止まった ' + fell + ' f'); }
// 8. 地上の味方 R28（検証 41.1）：立つ・歩くの長さは 60・120・180・240 f（切りかえの 1 f を含めて 61〜241 も）、歩く速さは 0.625 px／f。R29（任務 2。始めの組）は立ったまま動かない（42.1）
{ const at = (w, s, x) => { const m = w.m, d = s.X(x) - m.x; m.x += d; for (const f of m.feet) f.x += d; };
  const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const seq = new Map(), vs = new Set();
  run(w, 60 * 30, () => { at(w, s, 700); for (const a of s.mine.filter(a => a.h === 'r28')) { const q = seq.get(a) || seq.set(a, { ph: a.ph, n: 0, x: a.x, L: [] }).get(a); if (a.ph !== q.ph) { if ([q.ph, a.ph].every(p => p === 'stand' || p === 'walk')) /* 落ちる・跳ぶで切れた長さは数えない */ q.L.push(q.ph + ' ' + q.n); q.ph = a.ph; q.n = 0; } q.n++; if (a.ph === 'walk' && q.ph === 'walk' && q.n > 1) vs.add(((a.x - q.x) / S.gameUnits('l2').px).toFixed(3)); q.x = a.x; } });
  const L = [...seq.values()].flatMap(q => q.L.slice(1)), lens = L.map(t => +t.split(' ')[1]);
  const g2 = mk(22); g2.w.ghost = 1; run(g2.w, 300); const r29 = g2.s.mine.find(a => a.h === 'r28'), x0 = r29 && r29.x; run(g2.w, 600); const K = g2.s.d.l2.keys, c = g2.s.camT + g2.s.vh / 2, early = g2.s.act.filter(e => K[e.o10] < c).length;
  say(seq.size === 4 && L.length >= 8 && lens.every(n => [60, 120, 180, 240].includes(n) || [61, 121, 181, 241].includes(n)) && [...vs].every(v => Math.abs(Math.abs(+v) - 0.625) < 1e-6) && r29 && r29.x === x0,
    '地上の味方：任務 1 の ' + seq.size + ' 体、立つ・歩くの長さ ' + [...new Set(lens)].sort((a, b) => a - b).join('・') + ' f、歩く速さ ' + [...vs].join('・') + ' px／f。任務 2 の R29 ' + (r29 ? '動いた ' + ((r29.x - x0) / S.gameUnits('l2').px).toFixed(2) + ' px' : '無し')); }
// 9. 味方の傷と罰点（弾の box: null は、画面の外の味方に当てるため）（検証 40.1・41）：敵の弾は味方の装甲で減る（記録 $06039114 の威力 457 は装甲 5 で 30）。倒されると任務 1 の地上の味方は罰点 ＋600、任務 6 の艇は 0
{ const res = [];
  for (const [n, kd] of [[21, 'r28'], [26, 'r31']]) { const { w, s } = mk(n); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const o = s.d.l2.sp.find(q => q[7] === kd), m = w.m, d = s.X(Math.max(o[0], s.d.l2.keys[o[10]]) + 10) - m.x;   /* 組の鍵の先へ */ m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); s.todo.forEach(t => { if (t.o[2] !== 'a') t.done = 1; });
    run(w, 2); const a = s.mine.find(q => q.h === kd); if (!a) { res.push(n + ' 出ない'); continue; } const mid = e => { const b = S.enBox(e); return (b[1] + b[3]) / 2; }, h0 = a.hp; w.shots.push({ x: a.x, y: a.y + mid(a), vx: 0, vy: 0, life: 1, big: 1, own: 0, box: null, solidFrom: Infinity, rec: '06039114', ...T.l2wd('06039114'), age: 0 }); run(w, 1); const dmg = h0 - a.hp;
    a.hp = 1; w.shots.push({ x: a.x, y: a.y + mid(a), vx: 0, vy: 0, life: 1, big: 1, own: 0, box: null, solidFrom: Infinity, rec: '06039114', ...T.l2wd('06039114'), age: 0 }); const dp0 = s.pen; run(w, 1); res.push([n, dmg, s.pen - dp0, a.hp <= 0 ? 1 : 0]); }
  const f = (pw, r) => S.armDmg(pw, 0, T.L2AR.en[r]);
  say(res.every(Array.isArray) && res[0][1] === f(457, 5) && res[1][1] === f(457, 42) && res[0][2] === 600 && res[1][2] === 0 && res[0][3] && res[1][3], '味方の傷と罰点（任務・傷・罰点）：' + res.map(r => Array.isArray(r) ? r.slice(0, 3).join('・') : r).join('、') + '（原作 傷 ' + f(457, 5) + '・' + f(457, 42) + '、DP 600・0）'); }
// 10. 任務 6 の艇 R31（検証 41.2）：120 f 待ってから 123 f ごとに記録 $06039330 を右へ（味方の弾。3 発の列）
{ const { w, s } = mk(26); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const o = s.d.l2.sp.find(q => q[7] === 'r31'), m = w.m, d = s.X(s.d.l2.keys[o[10]] + 10) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); const ts = [];
  run(w, 600, i => { for (const q of w.shots) if (q.own && q.rec === '06039330' && !q.seen) { q.seen = 1; const b = s.mine.filter(a => Math.abs(a.y - q.y) < 1e-9).sort((u, v) => Math.abs(q.x - u.x - 16 * S.gameUnits('l2').px) - Math.abs(q.x - v.x - 16 * S.gameUnits('l2').px))[0]; ts.push([i, q.cp || 0, q.vx > 0 ? 1 : 0, b ? Math.round((q.x - b.x) / S.gameUnits('l2').px) : null]); } });
  const first = ts.filter(q => !q[1]).map(q => q[0]), by = [...new Set(first)], col = ts.filter(q => q[1]).length / Math.max(1, first.length);
  say(by.length >= 3 && by.slice(1).every((t, k) => t - by[k] === 123) && col === 2 && ts.every(q => q[2]) && ts.filter(q => !q[1]).every(q => q[3] === 16), '任務 6 の艇：撃った f ' + by.join('・') + '（間 123）、1 回に列の写し ' + col + '、右向き ' + ts.every(q => q[2]) + '、出る所 前 ' + [...new Set(ts.filter(q => !q[1]).map(q => q[3]))].join('/') + ' px（原作 16）'); }
// 11. 宇宙の大きい敵 R15（検証 47 章）：撃つのは自機を通りこして止まった時で、誘導弾は自機の側へ出る。寄ってきて止まった始めの 2 回は差が 32 px より遠い（減速で通りこす）。そのあと自機の近くで少しずつ寄り、わずかに通りこすたびに撃つ（検証 54 章の 30 拍の 1 回り）。撃つ構えは 3 拍、撃ったあとは 23 拍（検証 54 章。試作 247）
{ const { w, s } = mk(25); w.ghost = 1; const o = s.d.l2.sp.find(q => q[7] === 'r15'), m = w.m, d = s.X(o[0] - 120) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); s.todo.forEach(t => { if (t.o !== o) t.done = 1; });
  let e = null, ph = null, len = 0; const shots = [], lens = { 4: new Set(), 2: new Set() };
  run(w, 60 * 20, () => { e = e || s.act.find(q => q.h === 'r15'); if (!e) return; if (e.ph === ph) len++; else { if (lens[ph]) lens[ph].add(len); len = 1; } if (e.ph === 2 && ph !== 2) { const dx = (m.x - e.x) / S.gameUnits('l2').px, ms = s.act.filter(q => q.h === 'msl' && q.age <= 1); shots.push([dx, e.face, ms.length, ms.every(q => Math.sign(q.x - e.x) === Math.sign(dx))]); } ph = e.ph; });
  say(shots.length >= 2 && shots.every((q, i) => Math.sign(q[0]) === -q[1] && (i >= 2 || Math.abs(q[0]) > 32) && q[2] === 5 && q[3]), '宇宙の大きい敵：撃った時の自機との差・進む向き・誘導弾の数・自機の側か ' + shots.map(q => [q[0].toFixed(2), ...q.slice(1)].join('・')).join('、'));
  const L = k => [...lens[k]].join('/'); say(L(4) === '3' && L(2) === '23', '宇宙の大きい敵：撃つ構え ' + L(4) + ' 拍・撃ったあと ' + L(2) + ' 拍（原作 3・23）'); }
// 12. 任務 6 の 68 機（検証 49 章）：耐久力は副種類の表（0〜3 は 1000、4 は 300）、逃げると罰点 ＋1000。人型 R21 は見つけた時に会話 7（添え値 $0107 の下 4 ビット）
{ const { w, s } = mk(26); w.ghost = 1; const sp = s.d.l2.sp.filter(q => q[7] === 'r19'), hp = [0, 1, 2, 3, 4].map(k => [...new Set(sp.filter(q => q[8] === k).map(q => q[3]))].join('/'));
  s.todo.forEach(t => { t.done = 1; }); run(w, 1); const c = [s.camL + s.vw / 2, s.camT + s.vh / 2], far = { h: 'r19', x: s.X(c[0] + 1001), y: s.Y(c[1]), hp: 1000, hp0: 1000, age: 0, k7: 100, par: 0 };
  s.act.push(far); const dp0 = s.pen; run(w, 1); const said = []; const o = s.d.l2.sp.find(q => q[7] === 'r21');
  say(hp.join(',') === '1000,1000,1000,1000,300' && far.gone && s.pen - dp0 === 1000 && o && (o[8] & 15) === 7, '68 機：副種類 0〜4 の耐久力 ' + hp.join('・') + '、逃げて罰点 ＋' + (s.pen - dp0) + '（原作 1000）。人型の見つけた時の会話 ' + (o ? o[8] & 15 : '無し') + '（原作 7）'); }
// 13. 任務 2 の区域の入れかわり（検証 53・56.7・58.1 章。試作 247・249。入れかわりは任務の段階 L2DEF[22].seq の段で、会話の番号 s.tk が 1 になる）：門を壊す前は中心の横が $13A00 をこえても縦のまま。壊したあと、こえた拍に会話 1 を出し、下の限界を 512 へ寄せ終えたら軸が横（0）の区域へ（原作は 65 拍）
{ const { w, s } = mk(22); w.ghost = 1; const m = w.m, at = 0x13A00 / 16 - s.d.l2.o[0], open = () => T.l2free(s), go = x => { const d = s.X(x) - m.x, e = s.Y(300) - m.y; m.x += d; m.y += e; for (const f of m.feet) { f.x += d; f.y += e; } VS.cam(w, Infinity); };   // 原作の状態と同じく、登ったあとの高さ（縦 300）へ運ぶ
  run(w, 1); const ax0 = s.zn.kax; open(); go(at + 40); run(w, 2); const before = [s.zn.kax, s.tk === 1];   // 限界は開けて運ぶ（運ぶための試験の操作）
  s.todo.forEach(t => { t.done = 1; }); s.act.forEach(e => { if (e.h === 'gate') e.hp = 0; }); s.act = s.act.filter(e => e.hp > 0); go(at - 200); run(w, 2); open(); const mid0 = s.tk === 1; go(at + 40); run(w, 12, () => s.tk === 1); const said = s.msg, f0 = s.f, n = run(w, 300, () => s.zn.kax === 0), f1 = s.f;   // 〔試作 336〕台本は 1 拍に 1 段なので、運んだあと手前の段を 1 拍ずつ通ってから会話 1（前は同じ拍）
  say(ax0 === 1 && before.join() === '1,false' && !mid0 && s.tk === 1 && n > 0 && s.lim[3] === 512 && /会話 1/.test(said || ''), '任務 2 の区域：始めの軸 ' + ax0 + '、門の前 ' + before.join('・') + '、門のあと手前で ' + mid0 + '、こえて ' + (s.tk === 1 ? said + '、' + (f1 - f0) + ' 拍あと下の限界 ' + s.lim[3] + ' で軸 ' + s.zn.kax : '入れかわらない') + '（原作 1 → 0、会話 1、65 拍・512）'); }
// 14. R28 の着地（検証 52.2・56.3。試作 248）：上限の速さ（6 px／f）で着くと強い着地 72 拍、それより遅いと 27 拍
{ const at = (w, s, x) => { const m = w.m, d = s.X(x) - m.x; m.x += d; for (const f of m.feet) f.x += d; };
  const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); let a = null; run(w, 600, () => { at(w, s, 700); for (const q of s.mine) if (q.ph === 'land') q.wasLand = 1; a = s.mine.find(q => q.wasLand && q.ph === 'stand'); return a; }); const got = [], y0 = a.y;   // 一度着地して立った物を、その所から持ち上げて落とす
  for (const up of [20, 400]) { a.y = y0 + up * S.gameUnits('l2').px; a.ph = 'fall'; a.vy = 0; a.vx = 0; let n = 0, v = 0; run(w, 600, () => { at(w, s, 700); if (a.ph === 'fall') v = a.vy; if (a.ph === 'land') n++; else if (n) return 1; }); got.push([up, v.toFixed(2), n]); }
  say(got[0][2] === 27 && got[1][2] === 72, 'R28 の着地：' + got.map(q => q[0] + ' px 上から（着く前の速さ ' + q[1] + '）' + q[2] + ' 拍').join('、') + '（原作 27・72）'); }
// 15. 任務 3 の印（$002FFC02 のビット 4。検証 56.8・60.1。試作 249）：試合の時計（1＝61 拍。相手が出た時から）が 120 に着いても相手が残っていれば立ち、面をまたいで（w.carry.flag.late3）任務 6 の R21 の見つけた時の会話を 13 にする。先に倒せば立たない
{ const res = []; for (const left of [1, 0]) { const { w, s } = mk(23); w.ghost = 1; run(w, 400, () => s.foe, 4); let at = -1; run(w, 120 * 61 + 5, () => { if (!left && s.foe) s.foe.hp = 0; if (w.carry.flag.late3 && at < 0) at = s.f - s.clk0; }, 4); res.push([!!w.carry.flag.late3, at]); }   // 4：画面と同じ 1/240 秒の刻み（相手は物理の体。l2_duel.js の注）
  const { w, s } = mk(26); w.ghost = 1; w.carry.flag.late3 = 1; VS.kit.l2t.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); run(w, 1); const o = s.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: w.m.x + 100 * P, y: w.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); s.act.push(e); run(w, 2);   // 出る時と同じく人型の行で（設計の見直し 36）
  say(res[0][0] && res[0][1] === 120 * 61 && !res[1][0] && s.tk === 13, '任務 3 の印：相手が残る時 ' + res[0].join('・') + ' 拍、先に倒した時 ' + res[1][0] + '、印のあと任務 6 の R21 を見つけた会話 ' + s.tk + '（原作 立つ・120×61 拍、立たない、13）'); }
// 16. 任務の段階（検証 60.3・60.4・61.1。試作 249）：任務 6 は中心の横 5120 以上で敵が 0 なら右の限界を 8192 へ（敵が残る間は開けない）。任務 7 は時計 20 で会話 1、60 で下の限界を開ける（下へ寄せ始める）
{ const ox = (s, v) => v - s.d.l2.o[0] + 1024, go = (w, s, x) => { const m = w.m, d = s.X(x) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); }, res = [];
  for (const left of [1, 0]) { const { w, s } = mk(26); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = left ? [{ h: 'gen3b', x: w.m.x, y: w.m.y, hp: 10, hp0: 10, age: 0, k7: 100, still: 1 }] : []; s.lim[1] = s.W; T.l2edge(s); go(w, s, ox(s, 5120) + 200); run(w, 600, () => { w.m.vx = 0; }); res.push(s.lim[1] + s.d.l2.o[0] - 1024); }
  const { w, s } = mk(27); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const b0 = s.lim[3]; let t1 = -1, t60 = -1; run(w, 61 * 61, () => { if (s.tk === 1 && t1 < 0) t1 = s.f; if (s.lim[3] > b0 && t60 < 0) t60 = s.f; });
  say(res[0] !== 8192 && res[1] === 8192 && t1 === 20 * 61 && t60 === 60 * 61, '任務の段階：任務 6 の右の限界 敵が残る時 ' + res[0] + '・敵が 0 の時 ' + res[1] + '（原作 開けない・8192）、任務 7 の会話 1 ' + t1 + ' 拍・下を開け始める ' + t60 + ' 拍（原作 20×61・60×61）'); }
// 17. 任務 7 の時間切れ（検証 62.2・63・64.3。試作 250）：時計 60 のあと段を進め、段 16 で会話 4、時計 60 から 9161 拍で勝っていなければ負け（前は任務の時間 208 秒の決め打ち）
{ const { w, s } = mk(27); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); let t4 = -1, p16 = -1; run(w, 61 * 60 + 9300, () => { if (s.tk === 4 && t4 < 0) t4 = s.f; if (s.pull === 16 && p16 < 0) p16 = s.f; return s.result; });
  const c = 60 * 61; say(s.result === 'fail' && s.f - c === 9161 && t4 - c === 9001 && p16 === t4 && s.pull === 31, '任務 7 の時間切れ：時計 60 から段 16・会話 4 ' + (t4 - c) + ' 拍、負け ' + (s.f - c) + ' 拍（段 ' + s.pull + '）、わけ「' + s.lost + '」（原作 9001・9160 拍）'); }
// 18. 置き場の命令 −10（会話の番号に書く。検証 57.2。試作 251）：任務 1 は組を越えるごとに会話の番号が 1・3・4 になる（行 'M'。〔試作 256〕前は 'T'）
{ const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { if (t.o[2] !== 'M') t.done = 1; }); const got = [], go = x => { const m = w.m, d = s.X(x) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); };
  for (const x of [1000, 2200, 3400]) { go(x); run(w, 2); got.push(s.tk); }
  say(got.join() === '1,3,4', '置き場の命令 −10：任務 1 の会話の番号 ' + got.join('・') + '（原作 1・3・4）'); }
// 19. 任務 5 の通し（検証 60.2・65・66。試作 253。始めの会話 2 は組 3072。試作 366）：右へ進み、敵を倒しながら左の限界について左へ戻る。会話の番号は 3・4・5・6・1（人型を見つけた）・11（倒した）・12・9・7・8・13（種類 13 の時間切れ）・14・16（最後の敵を倒した。検証 515.1）・17（こわれ終わった）で、任務の成功
{ const { w, s } = mk(25); w.ghost = 1; const m = w.m, o = s.d.l2.o, tk = []; let x = Math.round(s.mx(m.x) + o[0] - 1024);
  const go = x => { const dx = s.X(x - o[0] + 1024) - m.x; m.x += dx; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; if (f.pvx != null) f.pvx = f.pvy = 0; } VS.cam(w, Infinity); };
  for (let k = 0; k < 400 && !s.result; k++) { const L = s.lim[0] + o[0] - 1024, R = s.lim[1] + o[0] - 1024, to = s.seq[0].i === 0 ? R - 100 : L + 60; x += Math.sign(to - x) * Math.min(64, Math.abs(to - x)); go(x);
    run(w, 30, () => { for (const e of s.act) if ((s.tk === 14 || e !== s.boss5) && !(e.h === 'r21' && e.plan && e.plan.ph === 'wait')) { e.hp = 0; S.felled(w, e); } if (tk[tk.length - 1] !== s.tk) tk.push(s.tk); return s.result; }); }   // 人型は見つけるまで（会話 1）、最後の敵は会話 14 まで倒さない
  say(s.result === 'win' && tk.filter(Boolean).join() === '2,3,4,5,6,1,11,12,9,7,8,13,14,16,17', '任務 5 の通し：会話 ' + tk.join('・') + '、' + s.result + '（原作 1・11・12・7・13・14 の順。3・4・5・6・9・8・17 は段と時計）'); }
// 20. 任務 4 の終わり（検証 70 章。試作 255）：中心が 15104 以上で敵が 0 なら会話 4、会話が閉じたら左の限界を 14592 へ寄せ、区域を読み直す（k0＝14592）。組 15104 の飛ぶ敵 r6 が 6 機出る（〔訂正 試作 364〕前は戦車としていた。検証 332.2）。添え値 1 の 2 機は 4 f おき、0 の 4 機は 15 f おきに撃つ
{ const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; const m = w.m, d = s.X(15104 - s.d.l2.o[0] + 1024 + 200) - m.x; s.lim[1] = s.W; T.l2edge(s); m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity);
  run(w, 3); const zk0 = s.zk; let f1 = -1; run(w, 600, () => { if (s.zk === 1) { f1 = s.f; return 1; } });   // 〔設計の見直し 50〕区域を読み直すのは会話 4 が閉じたあと（検証 70.2：会話 4 の 367 f あとに会話が閉じ、次の f に組 15104 を処理）
  const fly = s.act.filter(e => e.h === 'r6'), tanks = fly.length, t = f1 - s.tkF, par = fly.map(e => e.par).sort().join('');
  say(s.tk === 4 && zk0 === 0 && s.zk === 1 && t >= 240 && tanks === 6 && par === '000011', '任務 4 の終わり：会話 ' + s.tk + '、会話の間の区域 ' + zk0 + '、会話から ' + t + ' 拍で読み直した区域 ' + s.zk + '、飛ぶ敵 ' + tanks + '（銃の型 ' + par + '）（原作 4・0・会話が閉じたあと・1・6。会話の長さは試作の文の 240 拍【案】）'); }
// 21. 面をまたぐ印 $002FFC02 のビット 0（検証 73 章。試作 256）：任務 1 で味方の部隊が全部やられると会話 2 と印 lost1。印があると任務 2 の味方 R29 は出ず、任務 6 の組 5954 の会話は 6 でなく 12。任務 4 の −11（$C00000B9）はいつも 0 なので会話 9 の行は使う
{ const { w, s } = mk(21); w.ghost = 1; const m = w.m, d = s.X(600) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); const n = run(w, 600, () => s.mineN === 4); for (const a of s.mine) a.hp = 0; run(w, 2); const m1 = [n >= 0, s.tk, !!w.carry.flag.lost1];
  const r29 = f => { const { GM } = require('./world.js'); Object.assign(GM.carry, S.newCarry()); GM.carry.flag.lost1 = f; const w2 = play(VS.id(22), { keep: true }); run(w2, 60); return w2.st.mine.some(a => a.h === 'r28') && w2.st.tk === 2; };
  const m2 = [r29(0), r29(1)];
  const t6 = f => { const { w, s } = mk(26); w.carry.flag.lost1 = f; return s.d.l2.sp.filter(o => o[2] === 'M' && o[0] === 5954 && T.l2need(s, w, o[9].need)).map(o => o[3]); };
  const t4 = (() => { const { w, s } = mk(24); return s.d.l2.sp.filter(o => o[2] === 'M' && o[9] && T.l2need(s, w, o[9].need)).map(o => o[3]); })();
  say(m1[0] && m1[1] === 2 && m1[2] && m2[0] && !m2[1] && t6(0).every(v => v === 6) && t6(1).every(v => v === 12) && t4.join() === '9',
    '印 lost1：任務 1 で部隊が全部やられて会話 ' + m1[1] + '・印 ' + m1[2] + '、任務 2 の R29 と会話 2 印なし ' + m2[0] + '・印あり ' + m2[1] + '、任務 6 の会話 印なし ' + t6(0) + '・印あり ' + t6(1) + '、任務 4 の会話 ' + t4 + '（原作 2・立つ、出る・出ない（会話 2 も。検証 80.4）、6・12、9）'); }
// 22. 緑の爆弾の地面の段（検証 78.1。試作 260）：地面に着くと 32 拍燃え、地雷になって残る。自機が触れると火 1 つと、左右へ 8 拍おき・16 px おきに 7 つずつ広がる火（合わせて 15、幅 ±112 px）
{ const { w, s } = mk(24); w.ghost = 1; run(w, 2); const m = w.m, foot = Math.min(...m.feet.map(f => f.y)), b = { h: 'r4b', k7: 100, x: m.x + 300 * P, y: foot + 30 * P, vx: 0, vy: 0, cap: 6, pw: [5, 's16'], hp: 1, hp0: 1, hb: S.pxBoxes([0, 0], 1), ly: 1, hard: 1, age: 0, pts: 0, glw: 0 };
  s.act.push(b); w.enemies.push(b); let land = -1, mine = -1; run(w, 300, i => { if (land < 0 && b.ph === 'burn') land = i; if (b.ph === 'mine') { mine = i; return 1; } });
  const d = m.x - b.x, e = m.y - b.y; m.x -= d; m.y -= e; for (const f of m.feet) { f.x -= d; f.y -= e; } w.ghost = 0; const x0 = b.x, xs = new Set();
  const hurt = []; run(w, 70, () => { for (const q of s.act) if (q.h === 'blast') { xs.add(Math.round((q.x - x0) / P)); if (q.bd) hurt.push(Math.round((q.x - x0) / P)); } }); const v = [...xs].sort((a, c) => a - c), hv = [...new Set(hurt)];
  say(mine - land === 32 && v.length === 15 && v[0] === -112 && v[14] === 112 && hv.join() === '0', '緑の爆弾：燃える ' + (mine - land) + ' 拍、地雷のあと火 ' + v.length + ' つ（横 ' + v[0] + '〜' + v[v.length - 1] + ' px）、傷のある火の横 ' + hv + '（原作 32・15・±112、中心だけ。検証 80.2）'); }
// 任務 7 の下向きの気流（ユーザーの決定 2026-12-17。試作 288）：空気は段 n で n/4 px／拍で下へ流れ、機体を空気の速さへ引く。段 16 の流れに噴射のいちばん大きい加速が釣り合う。
//  段を置いて 600 拍（気流だけを測るので敵と弾は毎拍消す。〔試作 296〕前は敵の弾に押された分も混じっていた）：上へ噴かし続けると、段 12 は上がる・段 20 は下がる。何もしないと流れより遅く動き始め、やがて同じ速さで流される。空気の速さは 1/256 px／拍² で上がる
{ const VPF = S.gameUnits('l2').vpf, res = [];
  for (const [n, my] of [[12, 1], [20, 1], [8, 0]]) { const { w, s } = mk(27); s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.pull = n; s.airV = n / 4; const m = w.m, y0 = m.y;
    for (let i = 0; i < 600; i++) { frame(w, { mx: 0, my, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; s.pull = n; s.act = []; w.enemies.length = 0; if (w.shots) w.shots.length = 0; }
    res.push([n, my, Math.round((m.y - y0) / P), +(m.vy / VPF).toFixed(2)]); }
  const { w, s } = mk(27); s.todo.forEach(t => { t.done = 1; }); s.pull = 4; s.airV = 0; run(w, 60); const ramp = s.airV;
  say(res[0][2] > 0 && res[1][2] < 0 && res[2][2] < 0 && res[2][2] > -600 * 8 / 4 && res[2][3] === -8 / 4 && Math.abs(ramp - 60 / 256) < 2 / 256, '任務 7 の気流：' + res.map(r => '段 ' + r[0] + (r[1] ? '・上へ噴かす' : '・何もしない') + ' 600 拍で ' + r[2] + ' px（縦の速さ ' + r[3] + ' px／拍）').join('、') + '、空気の速さ 60 拍で ' + ramp.toFixed(3) + '（1/256 ずつ）'); }
// 試作 293（検証 141〜145）：R1 の段は歩く→撃つ→走る→撃つ…（「止まる」は無い）、R28 の跳ぶ組は 4 通りで右向き、強い機体の撃つ長さと腕の回る量は難しさの表、石の速さは 1/16 刻み
{ const { w, s } = mk(21); w.ghost = 1; const m = w.m, o = s.d.l2.sp.find(q => q[7] === 'r1' && !q[9]), dx = s.X(o[0] - 120) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); VS.cam(w, Infinity);
  let e = null; const seq = [];
  run(w, 60 * 30, () => { e = e || s.act.find(q => q.k7 === 51); if (!e || !e.ph) return; if (seq[seq.length - 1] !== e.ph) seq.push(e.ph); });
  // 走りながら跳んで軽く着くと、撃たずに走りの残りへ戻る（rfall → run。検証 235）
  const legs = seq.filter(p => p !== 'shoot'), alt = seq.every((p, k) => k === 0 || (p === 'shoot') !== (seq[k - 1] === 'shoot') || (seq[k - 1] === 'rfall' && p === 'run') || /^(jset|jup|fall|land|rset|rup|rfall|slide|stop)$/.test(p));
  say(seq[0] === 'walk' && seq.includes('run') && !seq.includes('idle') && alt, 'R1 の段：' + seq.join('・') + '（原作：歩く→撃つ→走る→撃つ…）'); }
{ const L = T.R28.leap, pairs = L.map(q => q.join('/')).join('・');
  say(L.length === 4 && L.every(q => q[0] >= 0) && pairs === '0/-5・0.5/-4・1/-3・1.5/-6', 'R28 の跳ぶ組（横／縦 px／f）：' + pairs + '（原作の 4 組、横はいつも右）'); }
{ const { w, s } = mk(24); const got = []; for (const gl of [1, 3, 5]) { s.gl = gl; got.push(T.GLT.r2.shoot[gl - 1] + '/' + T.GLT.r2.turn[gl - 1]); }
  say(got.join('・') === '50/1・70/4・110/12', '任務 4 の強い機体（難しさ 1・3・5 の撃つ長さ／腕の回る量）：' + got.join('・') + '（原作 50/1・70/4・110/12）'); }
// 試作 294（検証 161・165）：撃たれた反応は 1 発ごと（1〜49 は数えが 0 の時だけ 5）、R9 の選ぶ段（ゆっくりは離れる側、長さは乱数 & 127、走るは ＋53）
{ const H = T.l2harm({ d: { l2: { ar: {} } } }), r = (ds, r4) => { const e = { r4, r5: 0, hp: 1000 }; for (const d of ds) H(e, d); T.l2react(e); return e.r4 + (1000 - e.hp === ds.reduce((a, b) => a + b, 0) ? '' : '（受けた傷 ' + (1000 - e.hp) + '）'); };
  const got = [r([30], 0), r([30], 3), r([30, 30], 0), r([60], 3), r([250], 0), r([60, 250], 0), r([10, 250], 0)];   // 〔試作 304〕傷 50 以上のあとは数えが尽きるまで傷を受けない（検証 211）
  say(got.join('・') === '4・2・4・8・16・8（受けた傷 60）・16', '撃たれた反応（書いた f に 1 減る）：傷 30 →' + got[0] + '、数え 3 で傷 30 → ' + got[1] + '、30＋30 → ' + got[2] + '、数え 3 で 60 → ' + got[3] + '、250 → ' + got[4] + '、60 のあと 250 → ' + got[5] + '、10 のあと 250 → ' + got[6] + '（原作 4・2・4・8・16、60 のあとは受けない、1〜49 のあとは受けて 250 の数えを書く）'); }
// 〔設計の見直し 38〕R9 の選ぶ段（r9seg）の試験は、R9 を人型の行 HUM.r9 にしたので tests/l2_missions.js の R9 の項目へ移した
// 23. 敵ごとの装甲（検証 162・172 章。試作 297）：自機の弾は当たった時に的の装甲の行で数える。任務 6 の MG-120 の近（威力 1200・種類 0）は、行 35（60A013C）78・行 39（60A1CA8）12・行 40（60A3108）49・行 9（60A37A4）0。
//  緑の爆弾（行 8：[1000, 0]）は MG-100 の遠（威力 100）でも 10 減る。自機は自機の表（敵の弾の記録 $06039114 の近 457 → 24。倍率の前）。番号の無い物は行 4
{ const { w, s } = mk(26); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m, got = {};
  const hit = (h, wp, st) => { const e = { type: 'l2fly', ext: 1, h, par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([20 * P, 20 * P], 1), x: m.x + 60 * P, y: m.y, vx: 0, vy: 0, ly: 1, age: 0 }; w.enemies.push(e); const q = S.L2WPN[wp];
    w.shots.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 1, big: 0, own: 1, pw: q.pw, pt: q.pt, wdB: q.bd, age: st, eJ: w.dmgJ }); S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); w.enemies.length = 0; return 9999 - e.hp; };
  for (const h of ['r14', 'r16', 'r15', 'r21', 'r4b', 'none']) got[h] = hit(h, 'MG-120', 0);
  s.d.l2.ar['r4b'] = 8; const green = hit('r4b', 'MG-100', 99); delete s.d.l2.ar['r4b'];
  const me = S.shotDmg({ pw: [457, 400, 114], pt: 0, wdB: [2, 4], age: 0 }, S.armOf(w, m)), want = { 'r14': 78, 'r16': 12, 'r15': 49, 'r21': 0, none: 82 };
  say(Object.keys(want).every(h => Math.abs(got[h] - want[h]) < 1e-6) && Math.abs(green - 10) < 1e-6 && me === 24, '敵ごとの装甲（MG-120 の近）：' + Object.keys(want).map(h => h + ' ' + got[h]).join('・') + '、緑の爆弾（行 8）に MG-100 の遠 ' + green + '、自機に記録 $06039114 の近 ' + me + '（原作の式 78・12・49・0・行 4 の 82、10、24）'); }
// 24. 任務 2 の飛ぶ敵 $060A862C（検証 179・180。試作 299）：寄る → 上がる 30 f → 浮く（自機が止まっていれば横は動かない）。撃たれると 120 f 逃げてまた浮く。自機が横 400 px の外へ出ると寄るへ
{ const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m;   // 動きは場所によらないので、開けた任務 1 の始めで見る（任務 2 の始めは地図の左の端が近く、通りこすと地形に入る）
  const e = { type: 'l2fly', ext: 1, h: 'r6', par: 0, hp: 1000, hp0: 1000, hb: S.pxBoxes([14 * P, 10 * P], 1), x: m.x + 150 * P, y: m.y + 60 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; s.act.push(e); w.enemies.push(e);   // 自機とほぼ同じ高さ（上がった後が縦 200 px の中に入る）
  const ph = [], step = () => { const p0 = e.ph; run(w, 1, () => { s.act = s.act.filter(q => q === e); w.shots.length = 0; }); if (ph[ph.length - 1] !== e.ph) ph.push(e.ph); return p0; };
  let n = 0; while (e.ph !== 'hover' && n++ < 900) step(); const riseOk = ph.join() === 'seek,rise,gun,hover';
  const x0 = e.x; for (let i = 0; i < 120; i++) step(); const still = Math.abs(e.x - x0) / P;
  T.l2harm(s, w)(e, 10); let f = 0; while (e.ph !== 'hover' || f === 0) { step(); f++; if (f > 400) break; } const ph2 = ph.slice(4).join();
  const dx = e.x - 420 * P - m.x; m.x += dx; for (const q of m.feet) q.x += dx; step(); const back = e.ph;
  say(riseOk && still < 1e-9 && f === 123 && ph2 === 'hit,flee,gun,hover' && back === 'go', '任務 2 の飛ぶ敵：段 ' + ph.slice(0, 4).join('→') + '、撃たれて ' + ph2.replace(/,/g, '→') + '、浮く 120 f の横の動き ' + still.toFixed(2) + ' px、撃たれて浮くへ戻るまで ' + f + ' f、自機が 420 px 離れて ' + back + '（原作 寄る→上がる→E→浮く、0、G→H→E→浮く・見つけた f から浮くまで 123 f（G 1・H 120・E 1）、寄る始め A）'); }
// 25. R11 が倒れた時（検証 184。試作 299）：部品 110〜112 は 1 f 後、109 は 180 f 後、240 f で任務の勝ち
{ const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m;
  const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 200 * P, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b); s.boss5 = b; s.seq[2].i = 2;   /* 最後の敵が出たあとの段 */
  run(w, 3); const ps = b.parts || []; b.hp = 0; const at = {}; let win = -1;
  for (let i = 1; i <= 400; i++) { run(w, 1); ps.forEach((p, k) => { if (p.hp <= 0 && at[k] == null) at[k] = i; }); if (s.result === 'win' && win < 0) win = i; if (win > 0) break; }
  say(ps.length === 4 && at[1] === at[2] && at[2] === at[3] && at[0] - at[1] === 179 && win - at[1] === 360, 'R11 が倒れた時：部品 109・110・111・112 がこわれた拍 ' + [0, 1, 2, 3].map(k => at[k]).join('・') + '、勝ち ' + win + ' 拍（原作 110〜112 が 1 f 後、109 が 180 f 後、240 f で印、120 f 後に勝ち）'); }
// 26. ねらう向き（検証 195）：256 方向、象限の中で横の軸の側へ切り捨て（$060045C8）
{ const U = 2 * Math.PI / 1024, d = (x, y) => Math.round(S.aimDir(x, y) / U);
  const got = [d(100, 1), d(100, -1), d(-100, 1), d(-100, -1), d(1, 100), d(100, 100), d(100, 99), d(0, -5)].join(',');
  say(got === '0,0,512,-512,252,128,124,-256', 'ねらう向き（1 周 1024）：' + got + '（横の軸の側へ 4 きざみ。真下 −256・斜め 128）'); }
// 27. 艇が下げる機体（検証 216。試作 305）：艇 3 つに 1 つが R1 を吊る（後ろ 16・下 48 px）。艇が倒れると離れて落ち、ふつうの R1 になる
{ const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m, B = [];
  for (let k = 0; k < 4; k++) { const b = { type: 'l2fly', ext: 1, h: 'r3', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + (100 + 60 * k) * P, y: m.y + 120 * P, hy: m.y + 120 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, still: 1 }; B.push(b); s.act.push(b); w.enemies.push(b); }
  run(w, 2, null, 4); const hung = w.enemies.filter(e => e.hang), r = hung[0], who = B.map(b => b.hung).join('');
  const b = r && r.hang.to; let dx = 0, dy = 0; if (b) { b.x += 30 * P; run(w, 2, null, 4); dx = Math.round((r.x - b.x) / P * (b.face || 1)); dy = Math.round((b.y - r.y) / P); }
  let y0 = r ? r.y : 0, fell = 0, h1 = ''; if (b) { b.hp = 0; run(w, 30, null, 4); fell = Math.round((y0 - r.y) / P); h1 = r.h; }
  say(hung.length === 1 && who === '0010' && dx === -16 && dy === 48 && fell > 5 && h1 === 'r1' && !r.hang, '艇が下げる機体：艇 4 つで吊ったのは ' + who + '（3 つ目）、艇からのずれ 前へ ' + dx + '・下へ ' + dy + ' px、艇が倒れて 30 f で ' + fell + ' px 落ち、種類 ' + h1 + '（原作 3 つに 1 つ、∓16・48 px）'); }
// 27b. 艇が倒れて離れた機体の速さは、どの刻みで倒れても艇の速さ（検証 432.2。試作 472。前は 0 か 4 倍）
{ const got = [0, 1, 2, 3].map(k => { const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m;
    for (let i = 0; i < 3; i++) { const b = { type: 'l2fly', ext: 1, h: 'r3', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + (300 + 60 * i) * P, y: m.y + 120 * P, hy: m.y + 120 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; s.act.push(b); w.enemies.push(b); }
    run(w, 40, null, 4); const r = w.enemies.find(e => e.hang), b = r.hang.to, tick = () => { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); };
    for (let i = 0; i < 8 + k; i++) tick(); const v = b.vel[0]; b.hp = 0; tick(); return [r.w.m.vx / v, Math.abs(v) / P / 60, !r.hang]; });
  say(got.every(q => Math.abs(q[0] - 1) < 0.05 && q[1] > 0.5 && q[2]), '艇が倒れて離れた速さ ÷ 艇の速さ（4 つの刻み）：' + got.map(q => q[0].toFixed(2)).join('・') + '（艇 ' + got[0][1].toFixed(2) + ' px／f）'); }
// 27c. 縦の揺れ（検証 435.2・435.3。試作 472）：r6 は浮く間に始めの高さから下へ 10 px までを 128 f で往復（前は上下が逆）、大きい艇 r3 は 32 f で 1 周、幅 10 px
{ const wave = (h, set) => { const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m, y = m.y + 60 * P;
    const e = Object.assign({ type: 'l2fly', ext: 1, h, par: 0, hp: 1e4, hp0: 1e4, hb: S.pxBoxes([14 * P, 10 * P], 1), x: m.x + 60 * P, y, hy: y, hy0: y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }, set); s.act.push(e); w.enemies.push(e); const Y = [];
    for (let f = 0; f < 128; f++) { run(w, 1); Y.push((e.y - y) / P); } return [Math.min(...Y), Math.max(...Y), Y]; };
  const a = wave('r6', { ph: 'hover', cd: 1e9, wp: 0 }), b = wave('r3', { mv: 'stop', wt: 1e9, hv: 0, life3: 1e9, hung: 0 }), turn = b[2].filter((v, i) => i > 0 && i < 127 && v > b[2][i - 1] && v >= b[2][i + 1]).length;
  say(a[0] < -9 && a[0] > -11 && a[1] < 0.2 && b[0] < -9 && b[0] > -11.5 && b[1] < 0.2 && turn >= 3 && turn <= 4, '縦の揺れ：r6 は ' + a[0].toFixed(1) + '〜' + a[1].toFixed(1) + ' px、大きい艇は ' + b[0].toFixed(1) + '〜' + b[1].toFixed(1) + ' px（128 f に山 ' + turn + ' 回。原作 32 f で 1 周・幅およそ 10 px）'); }
// 28. QZ の部品の装甲（検証 221。試作 306）：芯 9、部品 56・56・56・50・50・51・52・53・53・54・54・55。威力 200 の種類 0 の弾は 行 56 で 0、行 50 で 7
{ const { w, s } = mk(27); w.ghost = 1; let n = 0; while (!(s.qzp && s.qzp.length) && n++ < 600) run(w, 1); const ar = (s.qzp || []).map(e => e.ar).join(','), d = k => S.armDmg(200, 0, S.armOf(w, s.qzp[k]));
  say(ar === '9,56,56,56,50,50,51,52,53,53,54,54,55' && d(1) === 0 && d(4) === 7, 'QZ の部品の装甲：' + ar + '、威力 200・種類 0 の傷 部品 1 で ' + (s.qzp ? d(1) : '-') + '・部品 4 で ' + (s.qzp ? d(4) : '-') + '（原作の表 行 56：(200×100−60000)÷10000 → 0、行 50：(200×520−32000)÷10000 ＝ 7.2 → 7）'); }
// 29. R11 の止まる段（検証 227。試作 307）：1/16 ずつ 0 まで（3 px／f から 48 f）、そのあと止まったまま 20 f（速さ 0 を見た f と絵の終わり 19 f。数えは 0 になった f を含めて 21）、行を選ぶ f は何もしない
{ const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m;
  const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 300 * P, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b);
  run(w, 1); b.si = 0; b.st = null; b.vx = 3; let act = 0, still = 0, pick = 0;
  for (let i = 0; i < 200; i++) { run(w, 1); const S = b.st; if (!S || S.k !== 'stop') { if (act) break; continue; } if (S.t === 0) pick++; else { act++; if (b.vx === 0) still++; } }
  say(pick === 1 && act === 68 && still === 21, 'R11 の止まる段：選ぶ f ' + pick + '、動きの f ' + act + '（うち止まったまま ' + still + '）（原作 速さ×16＋1 ＝ 49 f のあと待つ 19 f、行のあいだ 1 f）'); }
// 30. 吊っている間の艇の速さ（検証 229。試作 308）：機体を吊っている間は横の上限が半分（4 px／f）、離すと 8 px／f に戻る
{ const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const m = w.m;
  const b = { type: 'l2fly', ext: 1, h: 'r3', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 600 * P, y: m.y + 120 * P, hy: m.y + 120 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, hung: 0 };
  s.act.push(b); w.enemies.push(b); b.kid = { hp: 1, hang: { to: b } }; const top = n => { let v = 0; for (let i = 0; i < n; i++) { m.x = b.x - 600 * P; run(w, 1, null, 4); v = Math.max(v, Math.abs(b.hv || 0)); } return v; };
  const v1 = top(120); delete b.kid.hang; const v2 = top(120);
  say(v1 === 4 && v2 === 8, '吊っている間の艇の速さ：吊っている間 ' + v1 + '・離したあと ' + v2 + ' px／f（原作 4・8）'); }
// 31. カメラの倍率の演出（検証 28・197。試作 309）：任務の成功で目標 576 へ、1 f に差の 1/16（少なくとも 1）ずつ寄る
{ const { w, s } = mk(21); w.ghost = 1; w.m.wv.out = true; run(w, 60); const z0 = s.z, k0 = s.k; T.l2fx(s, w, 0); run(w, 1); const z1 = s.z; let n = 1; while (s.z !== 576 && n < 400) { run(w, 1); n++; }
  say(z0 === 320 && z1 === 336 && s.z === 576 && s.k < k0, 'カメラの倍率の演出：' + z0 + ' → 1 f 目 ' + z1 + '、見える広さ ×' + k0.toFixed(3) + ' → ×' + s.k.toFixed(3) + '、' + n + ' f で ' + s.z + '（原作 差/16 ずつ、少なくとも 1。320 → 576）'); }
// 32. 〔設計の見直し 38〕R9 の跳ぶ構えと着地（l2jump）の試験は、R9 を人型の行 HUM.r9 にしたので tests/l2_missions.js の R9 の項目へ移した（R21 は見直し 36 で同じ所へ）
// 33. R1 の着地の 2 つの長さ（検証 233。試作 311）：落ちる間のいちばん速い下向きが 6 px／f 以上なら強い 18 f、未満はふつう 8 f。走りながら跳んだ落ち（rfall）は 6 をこえた時だけ着地、ほかは走りの残りへ戻る（検証 236。試作 313）
{ const { w, s } = mk(21), VPF = S.gameUnits('l2').vpf, m = w.m, land = (ph, v) => { const e = { ph, pt: 0, d7: 1, rr: 40 }, em = { feet: [{ st: 'ST' }], vy: -v * VPF, vx: 0 }; T.legs(s, e, em, m, 'walk', () => {}); return e.ph + ' ' + e.pt; };
  const got = [land('fall', 5.9), land('fall', 6), land('rfall', 3), land('rfall', 7)].join('・');
  say(got === 'land 8・land 18・run 40・land 18', 'R1 の着地：縦 5.9・6 px／f で落ちて ' + got.split('・').slice(0, 2).join('・') + '、走りながら跳んで 3・7 px／f で ' + got.split('・').slice(2).join('・') + '（原作 6 未満 8 f・以上 18 f。走りながら跳んだ落ちは 6 をこえた時だけ着地、ほかは走りの残りへ戻る。〔試作 313〕検証 236）'); }
// 34. 別種と強い機体の足の段（検証 234。試作 312）：強い機体の跳ぶ構え 19 f、別種の止まりぎわ 16 f（11＋5）、R1 は 8・11
{ const { w, s } = mk(21), m = w.m, em = { feet: [{ st: 'ST' }], vy: 0, vx: 0 }, at = (L, ph, kick, pt = 5) => { const e = { ph, pt, d7: 1 }; T.legs(s, e, em, m, 'walk', () => {}, L, kick); return e.ph + ' ' + e.pt; }, G = T.L2LEG;
  const got = [at(G.hv, 'walk', true), at(G.r1, 'walk', true), at(G.w4, 'slide', false, 1), at(G.r1, 'slide', false, 1)].join('・');
  say(got === 'jset 19・jset 8・stop 11・stop 11', '別種と強い機体の足の段：強い機体・R1 の構え、別種・R1 の止まりぎわ ' + got + '（原作 19・8・11・11 f。〔試作 313〕別種の ＋5 は走りながら跳ぶ構えだった。検証 236.1）'); }
// 35. 跳ぶ高さ（検証 235・236・431.1。〔試作 471〕前は上がる長さ f を見ていた）：縦の初速 v ＝ (乱数 & m)＋a、上がる高さ v² ÷ (2×3/16) ＋ v ÷ 2 px。R1 は立って・走りながら 3〜6 px／f ＝ 26・45・69・99 px、強い機体は立って 0〜6・走りながら 0〜4（0 は跳ばずに落ちる段へ）。強い機体も走る間に跳ぶ
{ const { w, s } = mk(21), m = w.m, em = { feet: [{ st: 'ST' }], vy: 0, vx: 0 }, G = T.L2LEG, span = (L, ph) => { const got = new Set(); for (let i = 0; i < 400; i++) { const e = { ph, pt: 1, d7: 1 }; T.legs(s, e, em, m, 'walk', () => {}, L); got.add(Math.round((e.rise || 0) / S.gameUnits('l2').px)); } return [...got].sort((a, b) => a - b).join(','); };
  let rj = 0; for (let i = 0; i < 3000; i++) { const e = { ph: 'run', pt: 99, d7: 1 }; T.legs(s, e, em, m, 'run', () => {}, G.hv); if (e.ph === 'rset') rj++; }
  const got = [span(G.r1, 'jset'), span(G.r1, 'rset'), span(G.hv, 'jset'), span(G.hv, 'rset')].join('・');
  say(got === '26,45,69,99・26,45,69,99・0,3,12,26,45,69,99・0,3,12,26,45' && rj > 5 && rj < 60, '跳ぶ高さ：R1 立って・走りながら、強い機体 立って・走りながら ' + got + ' px、強い機体が 3000 拍の走りで跳んだ ' + rj + ' 回（原作 1/128）'); }
// 36. 人型の滑りの速め方は行ごと（検証 242。試作 314）：R26 1/16、R32 2/16、試合 1 人目 1/16、5 人目 3/16（1/16 px／f² の何個分）
{ const H = T.HUM, got = ['r26', 'r32', 'd1', 'd3', 'd4', 'd5'].map(k => H[k].dash.a * 16).join('・');
  say(got === '1・2・1・1・1・3', '人型の滑りの速め方：R26・R32・試合 1・3・4・5 人目 ' + got + '/16（原作 R26 1・R32 2・試合 1／4 人目 1・5 人目 3）'); }
// 37. 大きい車が着く所（検証 252。試作 315）：原作の世界の横 18432 px、画面の中心から 640 px 以上離れている時だけ。地図の右の端 −80 では着かない
{ const { w, s } = mk(24); w.ghost = 1; const m = w.m, dx = s.X(3211 - 100) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; VS.cam(w, Infinity); let n = 0; while (!s.cars && n++ < 120) run(w, 1);
  const big = s.cars && s.cars.find(c => c.role === 'big'), at = x => { big.x = s.X(x); big.hp = big.hp0 || 600; big.gone = 0; s.arrived = 0; run(w, 1); return s.arrived ? 1 : 0; };
  const got = big ? [at(s.W - 80), at(18432 - 2), at(18432 + 2)].join('・') : '-';
  say(got === '0・0・1', '大きい車が着く所：地図の右の端 −80・18430・18434 px で ' + got + '（原作 18432 px 以上で着く。画面の中心から ' + (big ? Math.round(Math.abs(s.mx(big.x) - (s.camL + s.vw / 2))) : '-') + ' px）'); }
// 38. 向きと出る所（検証 258・259・261。試作 316）：艇の向きは自機の側（動く向きでない）、R11 の部品 112 の誘導弾は表の行 4 から 0 へ、戦車の前は広げた画面の外でだけ自機の側へ
{ const { w, s } = mk(22); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; const m = w.m, inp = { mx: 0, aimX: m.x + 10, aimY: m.y };
  const b = { type: 'l2fly', ext: 1, h: 'r3', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 100 * P, y: m.y + 60 * P, hy: m.y + 60 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, hung: 0, hv: 3, mv: 'go', life3: 999 };
  s.act.push(b); w.enemies.push(b); frame(w, inp); const boatF = b.face + '/' + Math.sign(b.hv);   // 壁の無い所に置く（〔試作 394〕前の置き場は左の壁のすぐ横で、当たると横の速さが 0 になる）
  const R = T.R11.msl, seq = []; for (let mn = R.n[1]; mn > 0; mn--) seq.push(R.at[mn - 1].join(','));
  say(boatF === '-1/1' && seq.join(' ') === '32,-68 56,-60 8,-76 32,-68 56,-60', '向きと出る所：艇の向き／動く向き ' + boatF + '（原作 自機の側）、R11 の誘導弾の出る所 ' + seq.join(' ') + '（原作 (32,−68) (56,−60) (8,−76) (32,−68) (56,−60)）'); }
// 39. 戦車の前（検証 261。試作 316）：見える画面を 127 px 広げた枠の中では前を変えない（自機が後ろへ回っても）、外へ出た f に自機の側へ
{ const { w, s } = mk(21); w.ghost = 1; const m = w.m, o = s.d.l2.sp.find(q => q[7] === 'r5'), mv = x => { const d = s.X(x) - m.x; m.x += d; for (const f of m.feet) f.x += d; VS.cam(w, Infinity); };
  s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); mv(o[0] - 150); let e = null, n = 0; while (!e && n++ < 120) { frame(w, {}); e = s.act.find(q => q.h === 'r5'); }
  const f0 = e && e.face; if (e) { e.x = s.X(o[0]); mv(o[0] + 100); for (let i = 0; i < 5; i++) { frame(w, {}); e.hp = e.hp0; } } const f1 = e && e.face;
  if (e) { mv(o[0] + 700); for (let i = 0; i < 5; i++) { frame(w, {}); e.hp = e.hp0; } } const f2 = e && e.face;
  say(f0 === -1 && f1 === -1 && f2 === 1, '戦車の前：自機が左 ' + f0 + '、後ろ（右 100 px、画面の中）へ回って ' + f1 + '、右 700 px（画面の外）で ' + f2 + '（原作 −1・−1・1）'); }
// 40. 任務 4 の勝ち負け（検証 271。試作 321）：大きい車が着くのは負け（壊れた時と同じ道）。勝ちは台本の 2 段目：左の限界を寄せ終え、敵が 0、大きい車が生きている → 会話 5
{ const end = (live, arrive) => { const { w, s } = mk(24); w.ghost = 1; const m = w.m, dx = s.X(3211 - 100) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; VS.cam(w, Infinity); let n = 0; while (!s.cars && n++ < 120) run(w, 1);
    const big = s.cars.find(c => c.role === 'big'); s.seq[0].i = 2;   /* 勝ちの段（〔設計の見直し 50〕会話 4 の終わりを待つ段が 2 段目に入ったので 3 段目） */ s.movers = []; s.todo.forEach(t => { t.done = 1; }); s.act = []; if (!live) big.hp = 0; if (arrive) { big.x = s.X(18432 + 2); s.seq[0].i = 9; }
    run(w, 2); return (s.result || '-') + (s.tk === 5 ? '・会話 5' : '') + (s.lost ? '（' + s.lost + '）' : ''); };
  const a = end(1, 0), b = end(0, 0), c = end(1, 1);
  say(a === 'win・会話 5' && b.startsWith('fail（補給部隊の大きい車がやられた') && c.startsWith('fail（補給部隊の大きい車が先へ行ってしまった'), '任務 4 の終わり：敵 0・車が生きている ' + a + '、車が壊れた ' + b + '、車が着いた ' + c + '（原作：勝ちは会話 5、着くのは壊れたのと同じ負けの道。検証 271）'); }
// 41. 任務 3 の時間切れ（検証 277。試作 326）：試合 1〜3 は時計 120、4・5 は 180 で相手が残っていると、印 cut3（ビット 2）と（1〜3 だけ）late3（ビット 4）を立てて任務を終える（負けではない）。限りの前は続く
{ const got = []; for (const r of [0, 3]) { const { w, s } = mk(23); w.ghost = 1; s.round = r; run(w, 400, () => s.foe, 4); const lim = [120, 180][r ? 1 : 0];
    s.clk0 = s.f - (lim * 61 - 3); run(w, 1, null, 4); const before = s.result || '-'; s.clk0 = s.f - lim * 61; run(w, 2, null, 4);
    got.push('試合 ' + (r + 1) + '：' + before + '→' + (s.result || '-') + '・cut3 ' + (w.carry.flag.cut3 ? 1 : 0) + '・late3 ' + (w.carry.flag.late3 ? 1 : 0)); }
  say(got.join('、') === '試合 1：-→cut・cut3 1・late3 1、試合 4：-→cut・cut3 1・late3 0', '任務 3 の時間切れ：' + got.join('、') + '（原作 試合 1 は 120・両方の印、試合 4 は 180・ビット 2 だけ。どちらも任務を終える）'); }
// 42. 遠くで消えて罰点 1000 は緑の艇が落とす物 $060A0158（検証 279.2。試作 327）。種類 15（$060A0060）は表に無い
{ const { w, s } = mk(24); w.ghost = 1; run(w, 1); const P = S.gameUnits('l2').px, far = s.X(s.camL + s.vw / 2 + 1100), got = [];
  for (const h of ['r4b', 'gen3b']) { const e = { h, x: far, y: w.m.y, hp: 1, hp0: 1, age: 0, k7: 100, still: 1 }, p0 = s.pen; s.act.push(e); run(w, 1); got.push(h + ' ' + (s.act.includes(e) ? '残る' : '消える +' + (s.pen - p0))); if (s.act.includes(e)) e.hp = 0; }
  say(got.join('・') === 'r4b 消える +1000・gen3b 残る', '遠くで消えて罰点：' + got.join('・') + '（原作 落とす物 $060A0158 は 1000、種類 15 は罰点なし）'); }
// 43・44. 任務 4（検証 273・276。試作 329・330）：勝つと演出 0（寄る 576）、勝ちの会話が閉じると演出 1（引く 128）。会話 1・2 の間、大きい車は装甲 9（傷 0）で、車が先なら 128 拍ごと・後ろなら罰点が増えた拍に、車の並びを 100〜212 削る
{ const conv = () => { const { w, s } = mk(24); w.ghost = 1; const m = w.m, dx = s.X(3211 - 100) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; VS.cam(w, Infinity); let n = 0; while (!s.cars && n++ < 120) run(w, 1); return { w, s }; };
  { const { w, s } = conv(); s.seq[0].i = 2; s.movers = []; s.todo.forEach(t => { t.done = 1; }); s.act = []; run(w, 2); const z0 = s.zt; let n = 0; while (s.zt === z0 && n < 600) { run(w, 1); n++; }
    say(z0 === 576 && s.zt === 128 && n >= 230 && n <= 250, '任務 4 の勝ちの演出：勝った拍の目標 ' + z0 + '、' + n + ' 拍あとに ' + s.zt + '（原作 0 で 576、会話のあと 1 で 128）'); }
  const chip = (ahead, talk) => { const { w, s } = conv(); s.todo.forEach(t => { t.done = 1; }); s.act = []; const big = s.cars.find(c => c.role === 'big'), mid = s.camL + s.vw / 2; let cuts = 0, sum = 0;
    for (let i = 0; i < 400; i++) { big.x = s.X(mid + (ahead ? 700 : -700)); if (talk) { s.tk = 1; s.tkEnd = s.f + 100; } if (!ahead && i % 100 === 50) s.pen += 1; const before = s.cars.map(c => c.hp); for (const c of s.cars) c.hp = c.hp0 = Math.max(c.hp, 5000); const hp0 = s.cars.map(c => c.hp); run(w, 1); const d = hp0.map((h, k) => h - s.cars[k].hp).filter(v => v > 0); if (d.length) { cuts++; sum += d[0]; } }
    return cuts; };
  const A1 = chip(1, 1), A0 = chip(1, 0), B1 = chip(0, 1), { w, s } = conv(), big = s.cars.find(c => c.role === 'big'), q = { x: 0, y: 0, pw: [2000, 2000, 2000], pt: 0, t: 0 };
  s.tk = 1; s.tkEnd = s.f + 100; const row9 = S.armOf(w, Object.assign({}, big, { ar: 9 })), d9 = S.shotDmg(q, row9), d27 = S.shotDmg(q, S.armOf(w, big));
  say(A1 === 0 && A0 === 0 && B1 === 4 && d9 === 0 && d27 > 0, '任務 4 の会話 1・2 の間：車が先で 400 拍に削った回 ' + A1 + '（会話なし ' + A0 + '）、後ろで罰点が 4 回増えて ' + B1 + '、大きい車の傷 装甲 9 で ' + d9 + '・ふだん ' + d27 + '（原作 先にいる間は削らない＝検証 294・0・増えた拍ごと、装甲 9 は傷 0。〔試作 342〕前は先で 128 拍ごと）'); }
// 45. 任務 6 の R21 の銃の係（検証 288.2。試作 337・338）：待つ 180 → 誘導弾 4 発（14 拍おき、まっすぐ、爆発 s16）→ 待つ 240 → 弾 5 発（12 拍おき）→ はじめへ。
//  組の間は実（l2_m6_37a4_go）の 誘導弾の終わり→弾の始め 264・弾の終わり→誘導弾の始め 203・1 回り 557 と同じ
{ const { w, s } = mk(26); w.ghost = 1; s.gOn = 1; S.setGravity(S.G0); w.aMag = 0; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.gl = 1; const o = s.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: w.m.x + 100 * P, y: w.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); s.act.push(e);
  e.hum = Object.assign({}, e.hum, { pick: e.hum.pick.map(() => 'stand') });   // 撃つ拍だけを見るので、立たせておく：大砲の構えが入ると係が始めからになり（下の 47）、噴射で天井の下まで上がると誘導弾が出た所で天井に当たる
  const seen = new Set(), ms = [], bs = []; let woke = -1; const kind = new Set(), turn = new Set();
  for (let i = 0; i < 1600; i++) { const sh = new Set(w.shots); frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); w.m.hp = w.m.hpMax; e.hp = e.hp0; if (woke < 0 && e.plan && e.plan.ph !== 'wait') { woke = i; e.plan.ph = 'pick'; }   /* 起きると噴射で浮く（$060A3C54）ので、地上の段から始める */
    for (const q of s.act) if (q.h === 'msl' && !seen.has(q)) { seen.add(q); ms.push(i - woke); kind.add(q.pw && q.pw[2]); turn.add(q.turn); }
    if (woke >= 0 && w.shots.some(q => !sh.has(q) && q.rec === '06039344')) bs.push(i - woke); }
  const d = a => a.slice(1).map((v, k) => v - a[k]).join();
  say(ms[0] === 196 && d(ms.slice(0, 4)) === '14,14,14' && d(bs.slice(0, 5)) === '12,12,12,12' && bs[0] - ms[3] === 264 && ms[4] - bs[4] === 203 && ms[4] - ms[0] === 557 && kind.has('s16') && [...turn].join() === '-2',
    '任務 6 の R21 の銃の係：誘導弾 ' + ms.join('・') + ' 拍（爆発 ' + [...kind].join('・') + '、曲がる間 ' + [...turn].join('・') + '）、弾 ' + bs.join('・') + ' 拍'); }
// 46. 任務 3 の試合の間（検証 515.2。試作 562）：倒すと会話 5 → 閉じて 180 拍 → 会話 8 と演出 0 → 閉じて 191 拍 → 次の相手と会話 2。遠くで消えると会話 8 から（罰点 ＋1000）。会話の長さは試作の決まり（L2TALK＝240 拍）。〔訂正〕前の 593・413 拍は、原作の会話の長さが混じった数
{ const got = []; for (const how of ['far', 'down']) { const { w, s } = mk(23); w.ghost = 1; s.round = 0; run(w, 400, () => s.foe, 4); const e = s.foe, p0 = s.pen, z0 = s.zt;
    if (how === 'far') { const d = s.X(s.camL + s.vw / 2 + 1200) - e.x; e.x += d; if (e.plan) e.plan.x += d; if (e.w) { e.w.m.x += d; for (const f of e.w.m.feet) f.x += d; } } else e.hp = 0;
    run(w, 3, () => s.round > 0, 1); const r1 = s.round, tk = []; let n = 0, was = s.tkF, fx = '-'; run(w, 1000, () => { n++; if (s.tkF !== was) { was = s.tkF; tk.push(s.tk); } if (s.zt !== z0 && fx === '-') fx = s.tk; return s.foe; }, 1);   /* 試合が進んだ拍から数える */ got.push(how + '：試合 ' + r1 + '・罰点 +' + (s.pen - p0) + '・会話 ' + tk.join('→') + '・寄るのは会話 ' + fx + '・次まで ' + (Math.abs(n - (how === 'far' ? 431 : 851)) <= 3 ? 'よい' : n)); }
  say(got.join('、') === 'far：試合 1・罰点 +1000・会話 8→2・寄るのは会話 8・次まで よい、down：試合 1・罰点 +0・会話 5→8→2・寄るのは会話 8・次まで よい', '試合の相手が消えた・倒れた：' + got.join('、') + ''); }
// 46b. 抜けていた会話（検証 515.1。試作 562）：任務 3 は相手と自機の耐久が 2/3・1/3 を切ると出る（試合ごと）。任務 1 は会話 6 が閉じてから右が開く。任務 2 の門は 1 回目を撃ち終えると 5、任務 6 は味方の全滅で 4、任務 7 は時計 60 で 2
{ const tks = (s, f) => { let was = s.tkF; const L = []; f(() => { if (s.tkF !== was) { was = s.tkF; L.push(s.tk); } }); return L.join(); }, got = [];
  { const { w, s } = mk(23); w.ghost = 1; for (let r = 0; r < 2; r++) { run(w, 1200, () => s.foe, 4); got.push(tks(s, see => { for (const [a, b] of [[0.67, 1], [0.66, 0.67], [0.34, 0.66], [0.32, 0.5], [0.32, 0.32]]) { s.foe.hp = s.foe.hp0 * a; w.m.hp = w.m.hpMax * b; run(w, 1); see(); } })); s.foe.hp = 0; w.m.hp = w.m.hpMax; run(w, 3); } }
  { const { w, s } = mk(21); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); s.ep = 999; run(w, 2); const a = s.tk + '/' + s.movers.length; run(w, 243); got.push(a + '→' + s.movers.length); }
  { const { w, s } = mk(26); run(w, 3); s.mineN = 1; s.mine = []; run(w, 2); got.push('' + s.tk); }
  { const { w, s } = mk(27); w.ghost = 1; s.clk0 = s.f - 60 * 61; run(w, 3); got.push('' + s.tk + '/' + s.seq[0].i); }
  say(got.join(' ') === '3,6,4,7 3,6,4,7 6/0→1 4 2/2', '抜けていた会話：' + got.join('　')); }
// 46b2. 自機がやられると、画面は等倍へ戻る（検証 553.2。実：やられた f から 10 f で 295・293、20 f で 281・280、40 f で 261・260、60 f で 256）
{ const { w, s } = mk(21); w.m.wv.out = true; run(w, 60); const Z = [s.z]; w.m.hp = 0; for (let f = 1; f <= 60; f++) { frame(w, {}); Z.push(s.z); }
  say(Z[0] === 320 && [[10, 294], [20, 280.5], [40, 260.5], [60, 256]].every(([f, z]) => Math.abs(Z[f] - z) <= 3), 'やられたあとの倍率：' + [0, 10, 20, 40, 60].map(f => Z[f]).join('→') + '（原作 320→294→280→260→256）'); }
// 46c. 試合の間の画面の広さ（検証 276。$060381BE〜$06038288。試作 581）：勝つと寄り（576）、次の試合の始めに等倍（256）へ。画面が明るくなり終えて動けるようになるまで 256 のまま、そのあと武器の値（320）へ
{ const w = play(VS.id(23)), s = w.st, L = []; w.ghost = 1; let was = 0, held = 0; w.m.wv.out = true; const step = () => { w.m.hp = w.m.hpMax; frame(w, {}); const z = s.zt + (s.zMark ? '印' : ''); if (z !== was) { L.push(was = z); } held += s.zt === 256 && S.waiting(w); };
  for (let i = 0; i < 400 && !s.foe; i++) step(); s.foe.hp = 0; for (let i = 0; i < 1600 && !(s.round === 1 && s.foe && !S.waiting(w)); i++) step(); for (let i = 0; i < 3; i++) step();
  say(L.join('→') === '320→576印→256印→256→320' && Math.abs(held - 130) <= 1, '試合の間の画面の広さ：' + L.join('→') + '、256 で待つ間 ' + held + ' f（暗い画面が明るくなる間と同じ）'); }
// 47. 任務 6 の R21 の銃の係は大砲の構えの間は止まり、終わると始めから（検証 291。試作 342）
{ const { w, s } = mk(26); w.ghost = 1; s.gOn = 1; S.setGravity(S.G0); w.aMag = 0; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.gl = 1; const o = s.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: w.m.x + 100 * P, y: w.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); s.act.push(e); e.hum = { ...e.hum, pick: e.hum.pick.map(() => 'stand') };   // 立たせておく（下の 48 と同じ）
  let woke = -1, cut = -1, back = -1; const ms = [];
  for (let i = 0; i < 900; i++) { frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); w.m.hp = w.m.hpMax; e.hp = e.hp0; const q = e.plan; if (woke < 0 && q && q.ph !== 'wait') { woke = i; q.ph = 'pick'; }
    if (woke >= 0 && i - woke === 300 && cut < 0) { cut = i; q.ph = 'shoot'; q.t = 16; q.shot = 0; } if (cut >= 0 && back < 0 && q.ph !== 'shoot') back = i;
    for (const z of s.act) if (z.h === 'msl' && !z.seen) { z.seen = 1; ms.push(i); } }
  const after = ms.filter(t => t > back);
  say(back - cut === 36 && after[0] - back === 196, '任務 6 の R21：構えが ' + (back - cut) + ' 拍、終わってから誘導弾まで ' + (after[0] - back) + ' 拍（原作 構え 36 拍の間は止まり、始めからやり直す：実は構えの終わり f 1018 から誘導弾 f 1214 まで 196）'); }
// 49. 噴いて浮く段の値（検証 325.1。試作 358）：任務 6 の R21 と、任務 5・6 の味方 R25 の地面の形。1 拍の縦の増え方と、縦・横の上限
{ const got = [['r21', 3 / 16, 5, 10], ['r25g', 2 / 16, 3, 8], ['r9', 1 / 16, 2, 4]].map(([k, ay, vy, vx]) => { const T0 = T.HUM[k].thrust; return [k, T0.ay === ay && T0.vy === vy && T0.vx === vx && T0.ax === 3 / 16]; });
  const { w, s } = mk(26); w.ghost = 1; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); frame(w, {}); const o = s.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: w.m.x + 100 * P, y: w.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); s.gOn = 1; S.setGravity(S.G0); s.act.push(e); frame(w, {}); const q = e.plan; q.ph = 'thrust'; q.t = 240; q.vx = q.vy = 0; let up = 0, sd = 0, y0 = e.y, y1 = e.y;
  for (let f = 0; f < 90 && q.ph === 'thrust'; f++) { frame(w, {}); if (q.ph === 'thrust') { up = Math.max(up, -q.vy); sd = Math.max(sd, Math.abs(q.vx)); y1 = Math.max(y1, e.y); } }
  say(got.every(r => r[1]) && up <= 5 && up > 2 && sd <= 10 && sd > 4, '噴いて浮く値：' + got.map(r => r[0] + (r[1] ? ' 合う' : ' 違う')).join('、') + '。R21 は上へ ' + up.toFixed(1) + '・横へ ' + sd.toFixed(1) + ' px／f まで（上限 5・10。前は 2・4）、機体は ' + ((y1 - y0) / P).toFixed(0) + ' px 上がった'); }
// 48. 同じ係の、難しさごとの長さ（検証 320.4。試作 356）：1 組の誘導弾と弾の数、曲がる間
{ const got = [1, 2, 3, 4, 5].map(gl => { const { w, s } = mk(26); w.ghost = 1; s.gOn = 1; S.setGravity(S.G0); w.aMag = 0; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.gl = gl; const o = s.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: w.m.x + 100 * P, y: w.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); s.act.push(e);
    e.hum = Object.assign({}, e.hum, { pick: e.hum.pick.map(() => 'stand') });   // 上の 45 と同じ：立たせておく（浮いて天井に近いと、誘導弾が出た所で天井に当たり、数えられない）
    const seen = new Set(), old = new Set(); let n = 0, b = 0, turn = 0, woke = false;
    for (let i = 0; i < 1100 && !(b && e.cs === 0); i++) { frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); w.m.hp = w.m.hpMax; e.hp = e.hp0; if (!woke && e.plan && e.plan.ph !== 'wait') { woke = true; e.plan.ph = 'pick'; } s.gl = 6 - gl;   /* 途中で難しさが変わっても、作った時の値のまま */ for (const q of s.act) if (q.h === 'msl' && !seen.has(q)) { seen.add(q); n++; turn = q.turn; } for (const q of w.shots) if (q.rec === '06039344' && !old.has(q)) { old.add(q); b++; } }
    return n + '/' + b + '/' + turn; });
  const C = T.GLT.r21.cyc, want = C.map((c, k) => Math.floor(c[1] / 13) + '/' + (Math.floor((c[3] - 11) / 11) + 1) + '/' + T.GLT.r21.turn[k]); say(got.join() === want.join(), '任務 6 の R21：難しさ 1〜5 の 1 組の誘導弾／弾／曲がる間 ' + got.join('・') + '（原作の長さから数えた値 ' + want.join('・') + '）'); }
// 50. 任務 7 の QZ の芯（検証 326.4。試作 360）：突進は右 600 px から 110 f、ゆるむ 56 f、切りつけは縦に芯の −4〜+52 px で当たり、当たるのは 1 回で傷 1722（止まった自機）。
//  原作の実測は、足もとと芯の縦の差 −34〜+35 で当たり −54・+55 で外れ（自機の箱 31 px の上端・下端が切りつけの範囲から 6〜20 px 外れた時に外れる）。試作の機体は背が違うので、形の上端・下端を範囲の端から ±6 px ずらして見る（〔訂正 設計の見直し 62〕前は足もとの差で見ていた）
{ const S0 = at => { const { w, s } = mk(27); run(w, 60); const c = s.qzp[0], m = w.m; s.pull = 0; m.vx = m.vy = 0; c.ph = 'charge'; c.vx = c.vy = 0; c.x = m.x - 194 * S.gameUnits('l2').px;
    const X = [...Array(61).keys()].map(i => m.x + (i - 30) * 0.1), ys = []; for (let y = m.y - 6; y < m.y + 6; y += 0.05) if (X.some(x => S.bodyHit(m, m.P, x, y))) ys.push(y);
    c.y = at(ys[0], ys[ys.length - 1], S.gameUnits('l2').px); for (const q of s.qzp.slice(1)) q.qg = null; w.shots = [];
    m.hp = m.hpMax = 1e9; let n = 0; const h0 = m.hp; for (let f = 0; f < 60; f++) { const h = m.hp; frame(w, {}); if (m.hp < h) n++; } return [n, Math.round((h0 - m.hp) / w.dmgJ)]; };
  const R = [(lo, hi, u) => hi + (4 + 6) * u, (lo, hi, u) => hi + (4 - 6) * u, (lo, hi) => (lo + hi) / 2, (lo, hi, u) => lo - (52 - 6) * u, (lo, hi, u) => lo - (52 + 6) * u].map(S0);
  say(R.map(r => r[0]).join() === '0,1,1,1,0' && R.every(r => !r[0] || r[1] === 1722), 'QZ の切りつけ：機体の上端が範囲の下 6 px・範囲に 6 px 入る・真ん中・下端が 6 px 入る・上 6 px で当たる回数 ' + R.map(r => r[0]).join('・') + '（原作 0・1・1・1・0）、傷 ' + R.map(r => r[1]).join('・') + '（原作 1722）'); }
{ const { w, s } = mk(27); w.ghost = 1; let ph, t = 0; const L = {}; run(w, 60 * 120, () => { const c = s.qzp && s.qzp[0]; s.pull = 0; if (!c) return; if (c.ph !== ph) { if (ph) (L[ph] = L[ph] || []).push(t); ph = c.ph; t = 0; } t++; });
  say(L.slow && L.slow.every(n => n === 56) && L.charge && L.charge.some(n => Math.abs(n - 110) <= 1) && s.qz.ar === 57, 'QZ の段の長さ：' + JSON.stringify(L) + '（原作 slow 56・charge 110・rest 120・run 240〜496・adrift 300〜556。はじめの run は任務の時計 30 まで進まない）、本体の装甲の行 ' + s.qz.ar); }
// 51. 画面の中心から離れられる範囲（表 L2TIE。検証 326.2。試作 360）：回す種類は反対の端へ、止める種類は同じ側の端で止まり縦は中心へ。広さは R16 630×440・R21 600×400・ほか 640×448、R16 は画面の左の端 7680 px から放す
{ const { w, s } = mk(21); run(w, 1); const W0 = s.W, H = T.L2TIE.by; s.W = 9000; s.camL = 3000; const cx = s.camL + s.vw / 2, cy = s.camT + s.vh / 2;
  const at = (h, dx, dy, o) => { const e = Object.assign({ h, x: s.X(cx + dx), y: s.Y(cy + dy) }, o); T.l2tie(s, e); return [Math.round(s.mx(e.x) - cx), Math.round(s.my(e.y) - cy)].join('/'); };
  const got = ['r28', 'r32', 'r18', 'r26', 'r9', 'r16', 'r21', 'r23c'].map(h => at(h, -700, 0) + ' ' + at(h, 100, 500)), rel = [at('r28', -700, 0, { rel: 1 }), at('r26', -700, 0, { rel: 1 })];
  s.camL = 7680; const r16 = Math.round(s.mx((() => { const e = { h: 'r16', x: s.X(7000), y: s.Y(cy) }; T.l2tie(s, e); return e.x; })())); s.W = W0;
  const w1 = '640/0 100/-448', s1 = (x, y) => '-' + x + '/0 ' + x + '/0';
  say(got.join() === [w1, '-700/0 100/500', w1, s1(640), s1(640), s1(630), s1(600), s1(600)].join() && rel.join() === '-700/0,-640/0' && r16 === 7000, '画面から離れた時の収め方：左へ 700／下へ 500 px 離すと R32 はその場、R28・R18 ' + got[0] + '、R26 系・R9 ' + got[3] + '、R16 ' + got[5] + '、R21 ' + got[6] + '、QZ の芯 ' + got[7] + '。放した R28・R26 系 ' + rel.join('・') + '、R16 は画面の左の端 7680 で放す ' + (r16 === 7000)); }
// 52. レイノス2 の盾（検証 299.1。K の決定 2026-12-22。試作 361）：機体の前の板に触れた弾だけを受ける。傷は装甲の行 19 で盾の耐久 5000 から引き、尽きると下りる。脚・頭・背中は守らない
{ const mk1 = (sh = true) => { const w = play('t:flat', { mech: 'l2' }), m = w.m; w.enemies.length = 0; for (let f = 0; f < 60; f++) frame(w, { shield: sh, aimX: m.x + 100, aimY: m.y }); return { w, m }; };
  const hit = (dx, up, sh = true) => { const { w, m } = mk1(sh), foot = Math.min(...m.feet.map(f => f.y)), h0 = m.hp, s0 = m.wv.sh.hp; w.shots = [{ x: m.x + m.facing * dx * P, y: foot + up * P, vx: -m.facing * Math.sign(dx) * 0.01, vy: 0, life: 0.05, big: 0, own: 0, dmg: 10, box: null }]; frame(w, { shield: sh, aimX: m.x + m.facing * 100, aimY: m.y }); return (m.wv.sh.hp < s0 ? '盾' : m.hp < h0 ? '体' : '－'); };
  const got = [hit(20, 25), hit(5, 34), hit(20, 45), hit(-1, 35), hit(-7, 25), hit(20, 25, false)].join('');
  const { w, m } = mk1(); m.wv.sh.hp = 5; const x0 = m.vx; w.shots = [{ x: m.x + m.facing * 20 * P, y: m.y - 5 * P, vx: 0.01, vy: 0, life: 0.05, big: 0, own: 0, dmg: 10, box: null }]; frame(w, { shield: true }); frame(w, { shield: true });
  const E = S.armDmg(16700, 1, T.L2AR.en[19]);
  say(got === '盾盾－体体－' && !m.shield && E === 1419, '盾：前 20・高さ 25 px、前 5・高さ 34、前 20・高さ 45、前 −1・高さ 35（頭）、背中、構えない時の前 20 ＝ ' + got + '。尽きると下りる ' + !m.shield + '、威力 16700・種類 1 の傷 ' + E); }
// 53. 撃つ回り（検証 331。試作 363）：任務 1 の最後の敵は、出た時の任務の時計が 120 未満なら強い段。部品 109 は 656／836 f、110 は構え 22 f のあと 414 f おき、111 は自機が後ろにいれば 363 f おき（後ろ向きの砲。検証 343.1）、112 は 5／3 発
{ const seq = (clk, d) => { const { w, s } = mk(21), m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); T.l2free(s); s.clk0 = s.f - 61 * clk; const at = [[], [], []];
    const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b);
    run(w, 2600, i => { const k = (b.gc || []).map(c => c.k); if (b.k0) [0, 22, 0].forEach((rd, j) => { if (k[j] === rd + 1 && b.k0[j] === rd) at[j].push(i); }); b.k0 = k; b.x = m.x - d * P; b.y = m.y + 60 * P; b.vx = 0; b.face = 1; b.st = { k: 'wait', t: -5 }; b.hp = 5000; });
    return [b.tier].concat(at.map(a => a.length > 2 ? a[2] - a[1] : '-')).join(); };
  const got = [seq(37, 300), seq(198, 300), seq(37, -300)]; say(got.join(' ') === '1,656,414,- 0,836,414,- 1,-,-,363', 'R11 の強さの段と、部品 109・110・111 の撃つ間：時計 37 で ' + got[0] + '、198 で ' + got[1] + '、自機が後ろだと ' + got[2] + '（原作 段 1・段 0、109 は待ち 600・780、110 は 414、111 は後ろの時だけ 363）'); }
// 54. 任務 2 の門（検証 331.4。試作 363）：待つ（難しさの表）→ 会話 7 → 閉じて 30 f → 毎 f 撃つ（ほかの会話はすぐ閉じたことにする）
{ const gate = gl => { const { w, s } = mk(22), m = w.m; w.ghost = 1; const o = s.todo.find(t => t.o[7] === 'gate').o; s.todo.forEach(t => { t.done = 1; }); T.l2free(s); s.gl = gl; const e = { type: 'l2fly', ext: 1, h: o[7], par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 200 * P, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; s.act.push(e); w.enemies.push(e);
    let talk = 0, end = 0, n = 0, f1 = 0; const seen = new Set(); run(w, 900, i => { s.gl = gl; if (s.tk !== 7) s.tkEnd = 0; if (!talk && s.tk === 7) talk = i; if (talk && !end && !T.l2talking(s)) end = i; for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); if (f1 && i > f1 + 20) return; if (!f1) f1 = i; n++; } return f1 && i > f1 + 20; }); return [talk, f1 - end, n].join('/'); };
  const got = [1, 3, 5].map(gate); say(got.every((g, k) => { const [a, b, n] = g.split('/').map(Number); return Math.abs(a - [50, 200, 400][k]) <= 2 && Math.abs(b - 30) <= 2 && n === [1, 4, 9][k]; }), '任務 2 の門：難しさ 1・3・5 で 会話 7 の f／会話が閉じてから撃つまで／発数 ' + got.join('、') + '（原作 50・200・400／30／1・4・9）'); }
// 55. 飛ぶ敵 r6 の銃は添え値で 2 種類（検証 332.2。試作 364）：0 は記録 $060391DC を 15 f おき、1 は記録 $060392B8 を 4 f おき
{ const got = [0, 1].map(par => { const { w, s } = mk(24), m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); s.act = []; w.enemies.length = 0; const e = { type: 'l2fly', ext: 1, h: 'r6', par, hp: 1000, hp0: 1000, hb: S.pxBoxes([14 * P, 10 * P], 1), x: m.x + 150 * P, y: m.y + 60 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, ph: 'gun' }; s.act.push(e); w.enemies.push(e);
    const at = [], rec = new Set(), seen = new Set(); run(w, 100, i => { for (const q of w.shots) if (!q.own && q.rec && !seen.has(q)) { seen.add(q); at.push(i); rec.add(q.rec); } }); return [...rec].join() + ':' + [...new Set(at.slice(1).map((v, k) => v - at[k]))].join(); });
  say(got.join(' ') === '060391DC:15 060392B8:4', '飛ぶ敵の銃：' + got.join('・') + '（原作 型 0 は 15 f、型 1 は 4 f おき）'); }
// 56. 難しさごとの撃ち方（検証 332.3。試作 365）。4 人目が投げる段（銃の数えが 29 f 止まる。検証 325.2）は、銃だけを測るため入らせない。出た時の難しさで決まり、途中で変わっても変わらない：戦車は待ち 480・360・240 f のあと 5・13・20 発。試合の 3〜5 人目は 1 回り（待つ＋1、撃つ段＋1、切りかえ 2）と 1 回りの発数
{ const gun = (h, gl, n, rec, mk0) => { const { w, s } = mk0 ? mk0(gl) : mk(21), m = w.m; w.ghost = 1; let e; if (!mk0) { s.todo.forEach(t => { t.done = 1; }); T.l2free(s); run(w, 1); s.act = []; w.enemies.length = 0; s.gl = gl; const g = S.groundAt(m.x + 100 * P, m.y + 200 * P); e = { type: 'l2fly', ext: 1, h, par: 0, hp: 1e9, hp0: 1e9, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 100 * P, y: g > -1e8 ? g + 10 * P : m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; s.act.push(e); w.enemies.push(e); }
    const at = [], seen = new Set(); let i0 = -1; run(w, n, i => { const f = e || s.foe; if (f && f.gl0 != null) s.gl = 6 - gl; if (f) { f.hp = f.hp0; f.toss = null; } if (f && i0 < 0) i0 = i; if (e) { const d = e.x - 100 * P - m.x; m.x += d; for (const q of m.feet) q.x += d; }
      for (const q of rec === 'msl' ? s.act : w.shots) if (!seen.has(q) && (rec === 'msl' ? q.h === 'msl' : !q.own && q.rec === rec && !q.cp)) { seen.add(q); at.push(i - i0); } }); return at; };
  const tank = [1, 3, 5].map(gl => { const a = gun('r5', gl, 720, '06039150').filter((v, i, L) => i === 0 || v - L[i - 1] === 8).filter((v, i, L) => v - L[0] === 8 * i);   /* 1 回目の続けざまだけ（難しさ 5 は 720 f のうちに 2 回目が始まる） */ return a[0] + '/' + a.length; });
  const foe = r => gl => { const q = mk(23); q.s.round = r; q.s.wait = 1; q.s.gl = gl; return q; }, cyc = (r, gl, rec) => { const a = gun(null, gl, 1000, rec, foe(r)), k = a.findIndex((v, i) => i && v - a[i - 1] > 40); return (a[k] - a[0]) + '/' + k; };
  const d4 = [1, 3, 5].map(gl => cyc(3, gl, 'msl')), d5 = [1, 3, 5].map(gl => cyc(4, gl, '06039290'));
  say(tank.every((q, i) => { const [a, n] = q.split('/').map(Number); return Math.abs(a - [487, 367, 247][i]) <= 2 && n === [5, 13, 20][i]; }) && d4.join() === '244/5,194/6,234/13' && d5.join() === '412/2,274/3,244/4', '難しさ 1・3・5 の撃ち方：戦車 ' + tank.join('・') + '（原作 487/5・367/13・247/20）、試合 4 人目 ' + d4.join('・') + '（原作の表 244/5・194/6・234/13）、5 人目 ' + d5.join('・') + '（412/2・274/3・244/4）'); }
// 任務の始まりの画面（検証 548・551・552。プ＋実）：自機を置く点は (0, 0) から始まり、(160, 160) まで横 217 f・縦 54 f で落ち着く。残りの横のずれは原作の実（任務 1）。始まりの動きをしない世界（enter: false）では、始めから落ち着いている
{ const w = play('l2:7'), s = w.st, o = [s.eye.slice()], Z = [s.z]; for (let f = 1; f <= 240; f++) { frame(w, { fire: f > 100 && f < 103 }); o.push(s.eye.slice()); Z.push(s.z); } const REAL = [[5, 155.7], [35, 125.2], [65, 98], [95, 73.9], [125, 52.4], [155, 33.2], [185, 16.2], [215, 1.2]], end = k => o.findIndex(q => q[k] === 160), q = play('l2:7', { enter: false }).st.eye;
  say(o[0].join() === '0,0' && REAL.every(([f, d]) => Math.abs(160 - o[f][0] - d) < 1.6) && Math.abs(end(0) - 217) <= 2 && end(1) === 54 && q.join() === '160,160' && Z.slice(0, 101).every(z => z === 256) && Z.indexOf(320) - Z.findIndex(z => z !== 256) === 43, '任務の始まりの画面：置く点が落ち着くまで横 ' + end(0) + ' f・縦 ' + end(1) + ' f（原作 217・54）、倍率は撃つまで ' + Z[100] + '、撃ってから 320 まで ' + (Z.indexOf(320) - Z.findIndex(z => z !== 256) + 1) + ' f（原作 256・44）'); }
console.log(ok ? 'ok' : 'NG'); { // 任務 1 の会話 5：難しさ 5 のまま 4500 f（検証 515.1。段の表の条件 glFor）
  const w = play('l2:1', { enter: false }), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); s.f = 10000; s.gl = 5; s.glAt = s.f; let at = 0; const f0 = s.f; const run = (n, g) => { for (let i = 0; i < n && !at; i++) { if (g) { s.gl = g; } frame(w, {}); if (s.tk === 5) at = s.f - f0; } };
  run(3000); const early = at; s.hurtSum = 250; run(2); const gl = s.gl, t1 = s.f; s.kg = 1e3; run(62); const up = s.glAt - f0; run(4600);
  say(!early && gl === 4 && s.glAt - t1 <= 60 && at - up === 4500, '難しさ 5 のままの会話：途中で 4 に下がると数え直し、戻ってから ' + (at - up) + ' f（原作 4500）'); }
process.exit(ok ? 0 : 1);
