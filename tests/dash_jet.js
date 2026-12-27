// レイノス2 の自機・味方・試合の相手がダッシュで背中の噴射も使う決まり（sim.js の dashJet）。node tests/dash_jet.js
//  平地では、立った所から 90 f で、目標の速さか 5.2 px/f の遅い方の 85 % を越える。力の線は重心を通る。車輪が支えられない急な坂では噴かず、よじ登って倒れない。歩き・ダッシュの制動・ほかの作品では噴かない
const S = require('../src/sim.js'), px = S.gameUnits('l2').px; let bad = 0;
const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + s); };
S.setWorld(S.G0);
function run(set, solids, frames, inp) { S.setSolids(solids); const w = S.newWorld(S.PSETS[set]), m = w.m, r = { m, jet: 0, off: 0, top: 0 }; m.y = m.P.hStand - m.P.hip[1];
  for (let i = 0; i < frames * 4 && !m.fallen; i++) { const x = m.x, y = m.y; S.step(w, { aimX: m.x + 50, aimY: m.y, ...inp(i / 4) }, 1 / 240); r.top = Math.max(r.top, m.vx);
    for (const [a, b, u, v] of m.thr || []) { r.jet++; r.off = Math.max(r.off, Math.abs((a - x) * v - (b - y) * u) / Math.hypot(u, v)); } }
  return r; }
const flat = [[-1e4, 1e4, 0, -50]], dash = () => ({ mx: 1, dash: true });
for (const set of ['l2', 'l2b0', 'l2b2', 'l2b3', 'l2b4', 'l2b5', 'l2b6', 'l2b7']) { const r = run(set, flat, 90, dash);
  const v = r.top / px / 60, goal = r.m.P.vDash / px / 60; say(v > 0.85 * Math.min(goal, 5.2) && r.off < 1e-6 && !r.m.fallen, `${set}：90 f の最高 ${v.toFixed(2)} px/f（目標 ${goal.toFixed(1)}）、力の線と重心の離れ ${r.off.toExponential(1)} m`); }
for (const set of ['l2hum', 'l2hum32', 'l2duel1', 'l2duel2', 'l2duel3', 'l2duel5']) { const r = run(set, flat, 240, dash), goal = r.m.P.vDash; say(r.jet && r.top > 0.8 * goal && r.off < 1e-6 && !r.m.fallen, `味方・相手の ${set}：240 f の最高 ${r.top.toFixed(1)} m/s（目標 ${goal.toFixed(1)}）`); }
for (const k of [1.5, 2]) { const hill = [[-1e4, 1e4, 0, -50], [12, 32, 0, -50, 0, 0, 20 * k], [32, 90, 20 * k, -50]]; let fell = 0;
  for (let i = 0; i < 10; i++) { const r = run('l2', hill.map(q => q.map((v, j) => j < 2 && Math.abs(v) < 1e3 ? v + i * 0.3 : v)), 240, dash); if (r.m.fallen) fell++; }
  say(!fell, `傾き ${k} の坂へダッシュし続けて倒れた ${fell}/10 回`); }
say(!run('l2', flat, 60, () => ({ mx: 1 })).jet, '歩きでは噴かない');
{ const r = run('l2', flat, 90, f => (f >= 45 ? { mx: 0 } : dash())); say(r.jet > 0 && !r.m.thr.length, 'ダッシュを離すと止まる'); }
for (const set of ['valken', 'leynos']) say(!run(set, flat, 60, dash).jet, set + ' は噴かない');
process.exit(bad ? 1 : 0);
