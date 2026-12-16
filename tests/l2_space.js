// レイノス2 の宇宙の敵（カメラは自機に合わせて置く）（解析 55 の 8〜10 章。試作 223）
//  1. 宇宙の大きい敵（$060A3108）は誘導弾を 5 発出す。誘導弾は押し出し（横が 1/16 ずつ減る）→ 自機の方へ曲がる（上限 4 px／f）
//  2. 耐久力 10000 の機体（$060A1CA8）：任務 6 の 3 機は耐久力 4000。7 方向の弾（6 px／f）を撃つ。任務 5 の最後の場面（カメラの横 7680 以上）では動かない
//  3. 任務 6 の 11 機の敵（$060A62B0）：93 f に 1 発（16 px／f）
//  4. 任務 6 の最後（R22）：戦わない演出。艦が落ちて消えると終わる
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const run = (w, n, f) => { const m = w.m, s = w.vs; for (let i = 0; i < n; i++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); s.camL = Math.max(0, s.mx(m.x) - 128); s.camT = Math.max(0, s.my(m.y) - 112); VS.step(w, 1 / 60); m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const near = (n, h, dx, cam) => { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = VS.init(w, n); w.ghost = 1; const o = s.d.l2.sp.find(q => q[7] === h), m = w.m;
  const tx = s.X(o[0] + dx), ty = s.Y(o[1]), ddx = tx - m.x, ddy = ty - m.y; m.x += ddx; m.y += ddy; for (const f of m.feet) { f.x += ddx; f.y += ddy; } m.vx = m.vy = 0;
  if (cam != null) s.camL = cam; s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); return { w, s, o }; };
const v = q => Math.hypot(q.vx, q.vy) / (S.PXM * 60);
{ const { w, s } = near(25, '60A3108', -120); let e = null, msl = [], phases = new Set(), vmax = 0;
  run(w, 60 * 30, () => { e = e || s.act.find(q => q.h === '60A3108'); for (const q of s.act) if (q.h === '6036454' && !msl.includes(q)) msl.push(q); for (const q of msl) { phases.add(q.ph); vmax = Math.max(vmax, Math.abs(q.vx), Math.abs(q.vy)); } return msl.length >= 5 && msl.slice(0, 5).every(q => q.ph === 'home'); });
  say(msl.length >= 5 && phases.has('push') && phases.has('home') && vmax <= 4.5 + 1e-9, '宇宙の大きい敵：誘導弾 ' + msl.length + ' 発、動きの段 ' + [...phases].join('・') + '、速さの最大 ' + vmax.toFixed(2) + ' px／f'); }
{ const { w, s } = near(26, '60A1CA8', -150); let e = null; const sp = {};
  run(w, 60 * 20, () => { e = e || s.act.find(q => q.h === '60A1CA8'); for (const q of w.shots) if (!q.own && !q.s16) { q.s16 = 1; const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; } });
  say(e && e.hp0 === 4000 && sp[6] >= 7, '任務 6 の耐久力 10000 の機体：耐久力 ' + (e && e.hp0) + '（原作 4000）、弾（px／f：数） ' + JSON.stringify(sp)); }
{ const { w, s } = near(26, '60A62B0', -100); let e = null, n = 0, t0 = -1, t1 = -1;
  run(w, 60 * 8, i => { e = e || s.act.find(q => q.h === '60A62B0'); for (const q of w.shots) if (!q.own && !q.s18 && Math.round(v(q)) === 16) { q.s18 = 1; n++; if (n === 1) t0 = i; if (n === 2) t1 = i; } });
  say(n >= 3 && t1 - t0 === 93, '任務 6 の 11 機の敵：8 秒で ' + n + ' 発、間 ' + (t1 - t0) + ' f（原作 93）'); }
{ const { w, s } = near(26, '60A8764', -150); let t0 = -1, hit = 0;   // 4. 任務 6 の最後（R22）：撃っても減らず、艦が下へ落ちて消えると任務が終わる
  s.todo.forEach(t => { if (['60A8448', '60A85C4', '60A869A'].includes(t.o[7])) t.done = 0; });
  const f = run(w, 60 * 40, i => { const z = s.act.find(q => q.h === '60A8764'); if (z && t0 < 0) t0 = i; for (const q of s.act) if (q.inv) hit++; return s.result; });
  say(s.result === 'win' && f - t0 > 180, '任務 6 の最後：艦が出てから ' + ((f - t0) / 60).toFixed(1) + ' 秒で ' + s.result + '（撃てない物として数えた延べ ' + hit + '）'); }
{ const { w, s } = near(21, '60A4190', -150); let e = null, n = 0, t = [], x0 = null;   // 5. 任務 1 の戦車（R5）：13 発を 8 f おき（3 px／f）、走る・止まる
  run(w, 60 * 12, i => { e = e || s.act.find(q => q.h === '60A4190'); if (e && x0 == null) x0 = s.mx(e.x); for (const q of w.shots) if (!q.own && !q.s5 && Math.round(v(q)) === 3) { q.s5 = 1; n++; t.push(i); } });
  say(n >= 13 && t[12] - t[0] === 96, '任務 1 の戦車：12 秒で ' + n + ' 発、13 発目までの間 ' + (t[12] - t[0]) + ' f（原作 8 f × 12）、動いた ' + (e ? Math.round(s.mx(e.x) - x0) : 0) + ' px'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
