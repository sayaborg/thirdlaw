// 床の上で速まる間は背中の噴射でも押す決まりと、レイノス2 の機体が宙でも同じ噴射で横の速さを変える決まり（sim.js の dashJet）。node tests/dash_jet.js
//  平地では、立った所から 90 f で、目標の速さか 5.2 px/f の遅い方の 85 % を越える。力の線は重心を通る。車輪が支えられない急な坂では噴かず、よじ登って倒れない。歩きの速さに乗った後と、ダッシュの制動では噴かない
//  宙でも同じ噴射を使う：ダッシュから跳んで、方向を離すか逆を押すと横の速さが落ち、押し続けると残る。立って跳んで押すと 1 px/f まで。原作は romtools/scratch/verify/l2airrelease.py。バーニアで止めきれない回転も、噴射で早く止まる
const S = require('../src/sim.js'), px = S.gameUnits('l2').px; let bad = 0;
const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + s); };
S.setWorld(S.G0);
function run(set, solids, frames, inp, see) { S.setSolids(solids); const w = S.newWorld(S.PSETS[set]), m = w.m, r = { m, jet: 0, off: 0, top: 0 }; m.y = m.P.hStand - m.P.hip[1];
  for (let i = 0; i < frames * 4 && !m.fallen; i++) { const x = m.x, y = m.y; S.step(w, { aimX: m.x + 50, aimY: m.y, ...inp(i / 4) }, 1 / 240); r.top = Math.max(r.top, m.vx); if (see) see(m);
    for (const [a, b, u, v] of m.thr || []) { r.jet++; r.off = Math.max(r.off, Math.abs((a - x) * v - (b - y) * u) / Math.hypot(u, v)); } }
  return r; }
const flat = [[-1e4, 1e4, 0, -50]], dash = () => ({ mx: 1, dash: true });
for (const set of ['l2', 'l2b0', 'l2b2', 'l2b3', 'l2b4', 'l2b5', 'l2b6', 'l2b7']) { const r = run(set, flat, 90, dash);
  const v = r.top / px / 60, goal = r.m.P.vDash / px / 60; say(v > 0.85 * Math.min(goal, 5.2) && r.off < 1e-6 && !r.m.fallen, `${set}：90 f の最高 ${v.toFixed(2)} px/f（目標 ${goal.toFixed(1)}）、力の線と重心の離れ ${r.off.toExponential(1)} m`); }
for (const set of ['l2hum', 'l2hum32', 'l2duel1', 'l2duel2', 'l2duel3', 'l2duel5']) { const r = run(set, flat, 240, dash), goal = r.m.P.vDash; say(r.jet && r.top > 0.8 * goal && r.off < 1e-6 && !r.m.fallen, `味方・相手の ${set}：240 f の最高 ${r.top.toFixed(1)} m/s（目標 ${goal.toFixed(1)}）`); }
for (const k of [1.5, 2]) { const hill = [[-1e4, 1e4, 0, -50], [12, 32, 0, -50, 0, 0, 20 * k], [32, 90, 20 * k, -50]]; let fell = 0;
  for (let i = 0; i < 10; i++) { const r = run('l2', hill.map(q => q.map((v, j) => j < 2 && Math.abs(v) < 1e3 ? v + i * 0.3 : v)), 240, dash); if (r.m.fallen) fell++; }
  say(!fell, `傾き ${k} の坂へダッシュし続けて倒れた ${fell}/10 回`); }
for (const set of ['valken', 'leynos', 'l2']) { const r = run(set, flat, 300, () => ({ mx: 1 })); say(r.jet > 0 && r.off < 1e-6 && !r.m.thr.length, set + ' の歩き：歩き出しだけ噴き、最高速に乗ったら止まる'); }
{ const r = run('l2', flat, 90, f => (f >= 45 ? { mx: 0 } : dash())); say(r.jet > 0 && !r.m.thr.length, 'ダッシュを離すと止まる'); }
// 跳んで 1 秒後の横の速さ [px/f]。run0：助走、mx：離床してから押す向き。air：宙で噴いた刻みの数
function hop(set, run0, mx) { let air = -1, v0 = 0, v1 = null, n = 0; const w = 40;
  const r = run(set, flat, 150, f => ({ mx: air >= 0 ? mx : run0, dash: !!run0 && air < 0, jump: f >= w && f < w + 15, jumpPressed: f === w }), m => { const up = m.feet.every(q => q.st === 'AIR'), T = m.t0 = (m.t0 || 0) + 1;
    if (up && T > w * 4 && air < 0) { air = T; v0 = m.vx; } if (air >= 0 && T <= air + 240) { if (up && (m.thr || []).some(q => Math.hypot(q[2], q[3]) > 1e3)) n++; if (T === air + 240) v1 = m.vx; } });
  return { v0: v0 / px / 60, v1: v1 / px / 60, n, fell: r.m.fallen, A: r.m.P.zgA / px / 60 }; }
for (const set of ['l2', 'l2b0', 'l2b2', 'l2b3', 'l2b4', 'l2b5', 'l2b6', 'l2b7', 'l2hum']) { const off = hop(set, 1, 0), back = hop(set, 1, -1), on = hop(set, 1, 1), up = hop(set, 0, 1), still = hop(set, 0, 0), cut = 0.7 * Math.min(off.v0, off.A);
  say(![off, back, on, up, still].some(q => q.fell) && off.v0 - off.v1 > cut && back.v0 - back.v1 > cut && on.v1 > on.v0 * 0.8 && up.v1 > 0.8 && up.v1 < 1.1 && Math.abs(still.v1) < 0.05,
    `${set}：宙の 1 秒で、離す ${off.v0.toFixed(1)} → ${off.v1.toFixed(1)}、逆 ${back.v1.toFixed(1)}、押し続ける ${on.v1.toFixed(1)}、立って跳んで押す ${up.v1.toFixed(2)} px/f`); }
{ const spin = (set, burnT = Infinity) => { S.setSolids([[-1e4, 1e4, -500, -550]]); const w = S.newWorld(S.PSETS[set]), m = w.m; m.om = 6; m.burnT = burnT; let i = 0, top = 0; for (const f of m.feet) f.st = 'AIR'; for (; i < 960 && (Math.abs(m.om) > 0.3 || Math.abs(m.th) > 0.1); i++) { S.step(w, { aimX: m.x + 50, aimY: m.y }, 1 / 240); top = Math.max(top, Math.abs(m.th)); } return { t: i / 240, top }; };
for (const set of ['l2', 'valken', 'leynos', 'gh1']) { const a = spin(set); say(a.t < 1.2 && a.top < 0.6, `${set}：宙で秒速 6 rad に回されても、${a.top.toFixed(2)} rad までで、${a.t.toFixed(2)} 秒で戻る`); const b = spin(set, 0); say(b.t < 1.5 && b.top < 1.2, `${set}：主噴射を噴き終わった直後に回されても、${b.top.toFixed(2)} rad までで、${b.t.toFixed(2)} 秒で戻る`); } }
// ガンハザードの自機：宙で横へ押すと 2 px/f まで速まり、逆を押すと落ち、離すと惰性で進み、2 px/f より速い間はそこまで落ちる（romtools/gunhazard.py air）
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { const off = hop(set, 1, 0), back = hop(set, 1, -1), up = hop(set, 0, 1);
  say(![off, back, up].some(q => q.fell) && off.v1 > 1.7 && off.v1 < 2.1 && back.v0 - back.v1 > 2.9 && up.v1 > 1.6 && up.v1 < 2.1, `${set}：宙の 1 秒で、離す ${off.v0.toFixed(1)} → ${off.v1.toFixed(1)}、逆 ${back.v1.toFixed(1)}、立って跳んで押す ${up.v1.toFixed(2)} px/f`); }
// 宙で先の壁へ飛ぶ時：当たる前に速さを落とし、押したまま噴き続ければ壁の上へ出る（面 3-1 の始めの崖。高さ 11 m）
for (const set of ['l2', 'gh1', 'gh3', 'gh5']) { let hit = null, last = 0, top = false; const r = run(set, [[-1e4, 25, 0, -50], [25, 1e4, 11, -50]], 480, f => ({ mx: 1, jump: f >= 40 && f < 400, jumpPressed: f === 40 }), m => { if (hit == null && m.wallN) hit = last; last = m.vx; top ||= m.x > 27 && m.y > 11; });
  say(top && !r.m.fallen && hit < 6, `${set}：11 m の壁へ飛んで、当たる速さ ${(hit || 0).toFixed(1)} m/s、上へ出た ${top}`); }
for (const set of ['valken', 'leynos']) say(!hop(set, 1, 0).n, set + ' は宙でも横へ噴かない');
for (const set of ['valken', 'leynos']) { const r = run(set, flat, 60, dash), v = r.top / S.PXM / 60; say(r.jet > 0 && r.off < 1e-6 && !r.m.fallen && v > 2.5, `${set} のダッシュ：60 f で ${v.toFixed(2)} px/f（2.5 をこえる。車輪だけでは 0.7）`); }
// ガンハザードの自機：床でも背中と肩の噴射で速さを詰める（原作は 18 f で 1.1 px/f、歩きから約 9 px で止まる。sim.js の keen）
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { const u = S.PXM * 60, at = {}; let f = 0, x0 = 0, x1 = 0;
  const r = run(set, flat, 240, i => { f = i; return { mx: i < 120 ? 1 : 0 }; }, m => { if (f <= 24) at.v = m.vx / u; if (f <= 120) x0 = m.x; x1 = m.x; });
  const d = (x1 - x0) / S.PXM; say(!r.m.fallen && at.v > 0.9 && d < 20, `${set}：歩き出し 24 f で ${at.v.toFixed(2)} px/f、離して ${d.toFixed(0)} px で止まる`); }
// ガンハザードの自機のダッシュ：背中の噴射を出せる限りまで使い、原作に近い早さで速まる（原作は 21 f で 3 px/f）
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { let f = 0, at = 0; const r = run(set, flat, 60, i => { f = i; return dash(i); }, m => { if (!at && m.vx / S.PXM / 60 > 3) at = f; });
  say(!r.m.fallen && at > 0 && at < 32, `${set} のダッシュ：3 px/f まで ${at} f`); }
// 登れない段（原作の木箱の高さ 16 px）へダッシュし続けても、手前で噴いて速さを落とし、倒れずに段の前で止まる（原作も止まるだけ）
const ALL = ['valken', 'leynos', 'l2', 'l2b3', 'l2duel2', 'lyally', 'gh1', 'gh2', 'gh3', 'gh4', 'gh5'];
for (const set of ALL) { let fell = 0, over = 0; const n = 12, H = 16 * S.PXM;
  for (let i = 0; i < n; i++) { const X = (10 + i * 27) * S.PXM, r = run(set, [flat[0], [X, X + 60, H, -50]], 240, dash); if (r.m.fallen) fell++; if (r.m.x > X) over++; }
  say(!fell && !over, `${set}：段へダッシュして倒れた ${fell}/${n}、乗り上げた ${over}/${n}`); }
// 後ろ向き（自機を見たまま下がる敵と同じ）でも、前と同じ早さで歩き・ダッシュの速さが付き、段へ下がっても倒れない。原作は、向きで速さが変わらない
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5', 'ghfoe', 'ghshd', 'ghraid', 'ghgru']) { const far = (dash, back) => { let f = 0, x0 = 0; const r = run(set, flat, 108, i => { f = i; return { mx: i < 60 ? 0 : 1, dash: dash && i >= 60, aimX: back ? -1e6 : 1e6 }; }, m => { if (f < 60) x0 = m.x; }); return r.m.fallen ? 0 : (r.m.x - x0) / S.PXM; };   /* 60 f で向きを変えてから */
  const [a, b, c, d] = [far(false, 0), far(false, 1), far(true, 0), far(true, 1)]; say(b > 0.85 * a && d > 0.85 * c, `${set}：48 f で、歩き 前 ${a.toFixed(0)}・後ろ ${b.toFixed(0)} px、ダッシュ 前 ${c.toFixed(0)}・後ろ ${d.toFixed(0)} px`); }
for (const set of ALL) { let fell = 0; const n = 12, H = 16 * S.PXM;
  for (let i = 0; i < n; i++) { const X = (10 + i * 27) * S.PXM; if (run(set, [flat[0], [X, X + 60, H, -50]], 240, f => ({ ...dash(f), aimX: -1e6 })).m.fallen) fell++; }
  say(!fell, `${set}：後ろ向きに段へダッシュして倒れた ${fell}/${n}`); }
// 後ろ向きに歩く途中の切り返しも、体を大きく傾けずに短く終わる（逆へ動いている間も、進みたい向きへ噴く）
for (const set of ['gh2', 'gh5', 'ghgru']) { let f = 0, at = 0, tilt = 0; const r = run(set, flat, 240, i => { f = i; return { mx: i < 120 ? 1 : -1, dash: true, aimX: 1e6 }; }, m => { if (f > 120) { tilt = Math.max(tilt, Math.abs(m.th)); if (!at && m.vx < 0) at = f - 120; } });
  say(!r.m.fallen && at > 0 && at < 40 && tilt < 0.5, `${set}：前へダッシュ中に後ろへ切り返して、${at} f で向きが変わる。傾き ${(tilt * 57.3).toFixed(0)}° まで`); }
// 噴いて飛びながら切り返しても、体が倒れこまない（主噴射の首振りで足りない回す力を、背中と肩の噴射で出す）。傾きの残りは、横へ速まる胴に、振り子の足が遅れて付くため
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { let top = 0; const r = run(set, flat, 300, f => ({ mx: Math.floor(f / 40) % 2 ? -1 : 1, jump: f >= 30 && f < 200, jumpPressed: f === 30, throttle: 1 }), m => { top = Math.max(top, Math.abs(m.th)); });
  say(!r.m.fallen && top < 0.8, `${set}：噴いて切り返す間の傾きは ${(top * 57.3).toFixed(0)}° まで`); }
// 噴いて飛ぶ間も、横の速さが原作に近い早さで付く（原作は 1 px/f まで 16 f、1.85 px/f まで 30 f）
for (const set of ['gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { let at = null, f = 0, one = 0, two = 0; const r = run(set, flat, 100, i => { f = i; return { mx: at == null ? 0 : 1, jump: i >= 5, jumpPressed: i === 5, throttle: 1 }; }, m => { if (at == null && f > 5 && m.feet.every(q => q.st === 'AIR')) at = f; const v = m.vx / S.PXM / 60; if (!one && v > 1) one = f - at; if (!two && v > 1.85) two = f - at; });
  say(!r.m.fallen && one > 0 && one < 26 && two > 0 && two < 50, `${set}：噴いて飛びながら横へ押して、1 px/f まで ${one.toFixed(0)} f、1.85 px/f まで ${two.toFixed(0)} f`); }
// 壁に触れて向きを押したまま噴いても、壁へ押しつける力で昇れなくならない（面 1-5 の外壁の、高さ約 24 m の壁。押しつける分を打ち消さないと 21〜30 m）
for (const set of ['l2', 'gh1', 'gh2', 'gh3', 'gh4', 'gh5']) { let high = -1e9; const r = run(set, [[-1e4, 3, 0, -50], [3, 1e4, 60, -50]], 300, f => ({ mx: 1, jump: f >= 120, jumpPressed: f === 120, throttle: 1 }), m => { high = Math.max(high, m.y); });
  say(!r.m.fallen && high > 33, `${set}：壁に触れて押したまま噴いて、3 秒で ${high.toFixed(0)} m の高さ`); }
process.exit(bad ? 1 : 0);
