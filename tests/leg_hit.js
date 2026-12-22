// 弾の当たりの形（ユーザーの決定 2026-12-22：脚まで。検証 309 章、設計の見直し 62）：足の裏のすぐ上から頭まで当たる・しゃがむと低くなる・跳ぶと脚について上がる・脚に当たった弾の押しは股関節と足に分かれる
const S = require('../src/sim.js'), DT = 1 / 240; let ok = true; const say = (g, t) => { ok = ok && g; console.log((g ? 'ok  ' : 'NG  ') + t); };
const world = k => { S.setWorld(9.8); S.setSolids([[-1e6, 1e6, 0, -50]]); return S.newWorld(S.PSETS[k]); }, run = (w, o, n) => { for (let i = 0; i < n; i++) S.step(w, Object.assign({ mx: 0 }, o), DT); };
const span = m => { let lo = Infinity, hi = -Infinity; for (let y = -1; y < m.y + 6; y += 0.02) for (let x = -3; x <= 3; x += 0.1) if (S.bodyHit(m, m.P, m.x + x, y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); break; } return [lo, hi]; };
for (const [k, want] of [['valken', '原作 0.3〜5.7'], ['leynos', '原作 0.2〜5.9'], ['l2', '原作 0.1〜4.3'], ['suit', '敵の機体'], ['shield', '敵の機体']]) { if (!S.PSETS[k]) continue; const w = world(k), m = w.m; run(w, {}, 480); const a = span(m); run(w, { crouch: true }, 480); const b = span(m);
  run(w, {}, 480); for (let i = 0; i < 480 && !(m.vy < 0 && m.feet.every(f => f.st === 'AIR')); i++) S.step(w, { mx: 0, jump: i < 60, jumpPressed: i === 0 }, DT); const c = span(m);
  say(a[0] > -0.15 && a[0] < 0.3 && b[1] < a[1] - 0.3 && c[0] > 0.5, `${k}：当たる高さ 立つ ${a[0].toFixed(1)}〜${a[1].toFixed(1)} m（${want}）、しゃがむ ${b[0].toFixed(1)}〜${b[1].toFixed(1)}、跳ぶ ${c[0].toFixed(1)}〜${c[1].toFixed(1)}`); }
{ const w = world('valken'), m = w.m; run(w, {}, 480); const J = 5000, r = []; for (const y of [0.2, 1.5, m.y]) { const v = [m.vx, m.om]; S.strike(m, m.x + (y < 2 ? 0.1 : 0), y, J, 0); r.push((m.vx - v[0]) * m.P.M / J); [m.vx, m.om] = v; }
  say(r[0] < 0.1 && r[1] > 0.1 && r[1] < 0.9 && Math.abs(r[2] - 1) < 1e-6, '立っている時、当たった弾の押しのうち胴体へ伝わる割合：足首 ' + r[0].toFixed(2) + '・膝のあたり ' + r[1].toFixed(2) + '・胴体 ' + r[2].toFixed(2)); }
if (!ok) process.exitCode = 1;
