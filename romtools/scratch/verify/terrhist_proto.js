// 試作：平らでない所（坂 1/2・45 度の上りと下り、0.5 m の段、低い天井、無重力）での自機 3 つの動きを、版ごとに 1 行ずつの表（TSV）にする（検証 654 章）。使い方：node terrhist_proto.js 版の置き場 [組 …]
//  進みは 6 秒の横の m。「倒」は倒れていた秒。面の係は使わず、物理だけ（newWorld）で動かす
const R = require('path').resolve(process.argv[2]), S = require(R + '/src/sim.js'), DT = 1 / 240, BIG = 1e4;
const SL = (g, L = 400) => { const a = Math.abs(g), y0 = g < 0 ? a * L : 0; return [[-BIG, 4, y0, -900], [4, L, y0, -900, 4, y0, g > 0 ? a * L : 0], [L, BIG, g > 0 ? a * L : 0, -900]]; };
const STEP = up => [[-BIG, 4, up ? 0 : 40, -900], ...[...Array(80)].map((_, i) => [4 + i * 5, 9 + i * 5, up ? (i + 1) * 0.5 : 40 - (i + 1) * 0.5, -900])];
const flat = [[-BIG, BIG, 0, -900]];
for (const set of process.argv.length > 3 ? process.argv.slice(3) : ['valken', 'leynos', 'l2']) {
  const run = (sol, key, sec, inp, o = {}) => { try { S.setWorld(S.G0); S.setSolids(sol); S.setEnemies && S.setEnemies([]); if (o.zg && S.setGravity) S.setGravity(0); const w = S.newWorld(S.PSETS[set]), m = w.m; m.hp = m.hpMax = 1e9; const y = Math.max(...sol.filter(r => r[0] <= 0 && r[1] > 0).map(r => r[2]).filter(q => q < 900)); m.y += y; for (const f of m.feet) { f.y += y; if (f.py != null) f.py += y; }
      const st = i => S.step(w, { aimX: m.x + (i.mx < 0 ? -30 : 30), aimY: m.y, ...i }, DT); for (let k = 0; k < 360; k++) st({}); const x0 = m.x, y0 = m.y; let fell = 0, top = 0; for (let k = 0; k < sec * 240; k++) { m.hp = 1e9; m.fuel = 1; st(inp(k / 240, m)); if (m.fallen || m.getup) fell++; top = Math.max(top, m.y - y0); }
      const put = (n, v) => console.log([R.split('/').pop(), set, key + n, isFinite(v) ? +v.toFixed(2) : 'NaN'].join('\t')); put(' 進み', Math.abs(m.x - x0)); if (fell) put(' 倒', fell / 240); if (o.top) put(' 高さ', top); if (o.v) put(' 速さ', Math.hypot(m.vx, m.vy)); } catch (e) { console.log([R.split('/').pop(), set, key, 'err ' + e.message.slice(0, 40)].join('\t')); } };
  const go = d => () => ({ mx: d }), dash = () => ({ mx: 1, dash: true });
  for (const [n, g] of [['1/2', 0.5], ['45度', 1]]) { run(SL(g), '上り' + n + ' 歩き', 6, go(1)); run(SL(g), '上り' + n + ' ダッシュ', 6, dash); run(SL(-g), '下り' + n + ' 歩き', 6, go(1)); run(SL(-g), '下り' + n + ' ダッシュ', 6, dash); run(SL(-g), '下り' + n + ' 歩いて離す', 8, t => ({ mx: t < 3 ? 1 : 0 })); run(SL(g), '上り' + n + ' 走って跳ぶ', 6, t => ({ mx: 1, jump: t > 2 && t < 2.1, jumpPressed: t > 2 && t < 2.02 })); }
  for (const up of [1, 0]) { run(STEP(up), (up ? '上り' : '下り') + 'の段 歩き', 6, go(1)); run(STEP(up), (up ? '上り' : '下り') + 'の段 ダッシュ', 6, dash); }
  { S.setWorld(S.G0); const P = S.PSETS[set], roof = P.hStand + 4.2; run([...flat, [-BIG, BIG, 1e3, roof]], '低い天井 歩いて長く跳ぶ', 6, t => ({ mx: 1, jump: t > 2 && t < 3, jumpPressed: t > 2 && t < 2.02 }), { top: 1 }); }
  run([[-BIG, BIG, -500, -900]], '無重力 2 秒押す', 2, go(1), { zg: 1, v: 1 }); run([[-BIG, BIG, -500, -900]], '無重力 2 秒押して 3 秒離す', 5, t => ({ mx: t < 2 ? 1 : 0 }), { zg: 1, v: 1 }); run([[-BIG, BIG, -500, -900]], '無重力 右 2 秒左 2 秒', 4, t => ({ mx: t < 2 ? 1 : -1 }), { zg: 1, v: 1 }); }
