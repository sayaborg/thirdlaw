// レイノス2 の決まりの小さな試験（試作 241）：傷の式と装甲、爆発の点、罰点 DP と逃げる本体、任務 6 の腕、試合の 2 人目の組の間
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const T = VS.kit.l2t, P = S.PXM;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };
const mk = n => { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = VS.init(w, n); return { w, s }; };
// 1. 車の装甲（検証 29.2 の例）：威力 233 の種類 0 は ほかの車 14・先頭 7、威力 3966 は 276・184
{ const f = (pw, a) => T.l2f(pw, 0, T.L2ARM[a]); const got = [f(233, 29), f(233, 28), f(3966, 29), f(3966, 28)];
  say(got.join() === '14,7,276,184', '車の装甲：威力 233 → 小さい車 ' + got[0] + '・先頭 ' + got[1] + '、威力 3966 → ' + got[2] + '・' + got[3] + '（原作 14・7・276・184）'); }
// 2. 爆発の点（検証 27.1）：点の間 16 なら横 0・23.5 で当たり、24.5 で外れ。点の間 8 なら 15.5 で当たり、16.5 で外れ（ちょうど 8・24 の線だけ外れる所は、小数の位置では測らない）
{ const { w, s } = mk(21); w.ghost = 0; const c = T.meAt(s, w), res = [];
  for (const [br, dx] of [[16, 0], [16, 23.5], [16, 24.5], [8, 15.5], [8, 16.5]]) { const hp = w.m.hp = w.m.hpMax, e = { x: c[0] + dx * P, y: c[1], hp: 1 }; T.l2blast(e, 5, 2, br); T.blastStep(s, w, e); res.push(w.m.hp < hp ? 1 : 0); }
  say(res.join('') === '11010', '爆発の点：間 16 で横 0・23.5・24.5 px ＝ ' + res.slice(0, 3).join('') + '、間 8 で 15.5・16.5 px ＝ ' + res.slice(3).join('') + '（原作 110・10）'); }
// 3. 逃げる本体と罰点（検証 30・32 章）：画面の中心から横 1000 px より遠い R14 は消えて DP ＋1000。任務 4 の大きい車は DP が 6500 をこえると毎 f 1 減る
{ const { w, s } = mk(24); w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 1); const c = [s.camL + s.vw / 2, s.camT + s.vh / 2];
  const far = { h: '60A013C', x: s.X(c[0] + 1001), y: s.Y(c[1]), hp: 10, hp0: 10, age: 0, k7: 100 }, near = { h: '60A013C', x: s.X(c[0] + 999), y: s.Y(c[1]), hp: 10, hp0: 10, age: 0, k7: 100, still: 1 };
  s.act.push(far, near); run(w, 1); const dp1 = s.dp;
  say(far.gone && !near.gone && dp1 === 1000, '逃げる本体：中心から 1001 px は消えた ' + !!far.gone + '、999 px は残った ' + !near.gone + '、DP ' + dp1 + '（原作 1000）');
  const P0 = w.m.x; w.m.x = s.X(3300); for (const f of w.m.feet) f.x += w.m.x - P0; run(w, 2); const big = s.cars && s.cars.find(q => q.role === 'big');
  if (!big) say(false, '補給部隊が出なかった'); else { s.dp = 6501; const h0 = big.hp; run(w, 10); const h1 = big.hp; s.dp = 6500; run(w, 10);
    say(h0 - h1 === 10 && big.hp === h1, '大きい車：DP 6501 で 10 f に ' + (h0 - h1) + ' 減った、6500 では ' + (h1 - big.hp) + '（原作 1 ずつ・0）'); } }
// 4. 任務 6 の腕 3 本（検証 29.1）：出た所のずれ、待ち、段 1・段 2 の動きの合計
{ const { w, s } = mk(26); w.ghost = 1; const sp = s.d.l2.sp, res = [];
  for (const h of Object.keys(T.R22.arm)) { const o = sp.find(q => q[7] === h); if (!o) { res.push(h + ' 無し'); continue; } }
  const o0 = sp.find(q => q[7] === '60A8764'), P0 = w.m.x, dx = s.X(o0[0] - 150) - P0; w.m.x += dx; w.m.y = s.Y(o0[1]); for (const f of w.m.feet) { f.x += dx; f.y = w.m.y; } VS.cam(w, true); s.todo.forEach(t => { if (!Object.keys(T.R22.arm).includes(t.o[7]) && t.o[7] !== '60A8764') t.done = 1; });
  run(w, 2); const arms = s.act.filter(e => T.R22.arm[e.h]), at0 = new Map(arms.map(e => [e, [e.x, e.y]]));
  const cut = s.cut22; run(w, 700, () => { w.m.x = s.X(o0[0] - 150); });
  for (const e of arms) { const q = T.R22.arm[e.h], ex = q.v1[0] * q.n1 + q.v2[0] * q.n2, ey = -(q.v1[1] * q.n1 + q.v2[1] * q.n2), a = at0.get(e); res.push([e.h, ((e.x - a[0]) / P).toFixed(2), ((e.y - a[1]) / P).toFixed(2), ex.toFixed(2), ey.toFixed(2)]); }
  say(cut > 0 && arms.length === 3 && res.every(r => Array.isArray(r) && Math.abs(r[1] - r[3]) < 0.02 && Math.abs(r[2] - r[4]) < 0.02), '任務 6 の腕（動いた横・縦 px／原作）：' + res.map(r => Array.isArray(r) ? r[0] + ' ' + r[1] + '・' + r[2] + '／' + r[3] + '・' + r[4] : r).join('、') + '、演出の始め ' + (cut > 0)); }
// 5. 試合の 2 人目の組の間（検証 31 章）：撃つ 60 f → 待つ 53〜180 f と歩く 60〜240 f を交互に
{ const { w, s } = mk(23); w.ghost = 1; s.round = 1; s.wait = 1; const seq = []; let cur = null, len = 0;
  run(w, 60 * 40, () => { const e = s.foe; if (!e) return; e.hp = e.hp0; if (e.ph !== cur) { if (cur) seq.push([cur, len]); cur = e.ph; len = 0; } len++; });
  const mid = seq.slice(1), alt = mid.filter(q => q[0] !== 'shoot'), shoots = mid.filter(q => q[0] === 'shoot');
  const good = alt.length >= 4 && alt.every((q, i) => q[0] === alt[0][0] ? i % 2 === 0 : i % 2 === 1) && alt.every(q => q[0] === 'wait' ? q[1] >= 53 && q[1] <= 180 : q[1] >= 60 && q[1] <= 240 && q[1] % 60 === 0) && shoots.every(q => q[1] === 60);
  say(good, '試合の 2 人目の組の間：' + mid.map(q => q[0] + ' ' + q[1]).join('・') + ' f'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
