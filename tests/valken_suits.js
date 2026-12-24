// ヴァルケンの、大きさの違う機体と車（試作 603）
//  機体：全高が絵の高さ（VK_TALL）、慣性が重さと半径に合う、原作の歩く速さで倒れずに歩き、止まる。車：戦車は置き場の ±48 px を行き来し、撃たれると重さに応じて押される
const S = require('../src/sim.js'); const { play, frame } = require('./world.js'); const out = []; let ok = true, dt = 1 / 240;
const say = (t, r) => { ok = ok && r; out.push(t + (r ? '' : '　NG')); };
for (const [k, tall] of [['v18', 31], ['v54', 31], ['v102', 31], ['v50', 45], ['v104', 52]]) {
  S.setWorld(S.G0); S.setSolids([[-1e5, 1e5, 0, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m, P = m.P; let th = 0, v = 0; const go = (n, mx) => { for (let i = 0; i < n; i++) { S.step(w, { mx, aimX: m.x + 30, aimY: m.y }, dt); th = Math.max(th, Math.abs(m.th)); if (mx && i > n / 2) v = Math.max(v, m.vx); } };
  go(480, 0); const h = (P.hStand - P.hip[1] + P.head) / S.PXM; go(1440, 1); const x = m.x, v1 = m.vx; go(960, 0); const d = (m.x - x) / S.PXM;
  say(k + '：全高 ' + h.toFixed(1) + ' px、歩き ' + (v1 / S.PXM / 60).toFixed(2) + '／' + (P.vWalk / S.PXM / 60).toFixed(2) + ' px／f、放して ' + d.toFixed(0) + ' px で止まる、傾き ' + (th * 57.3).toFixed(0) + '°', Math.abs(h - tall) < 0.01 && Math.abs(P.I / (P.M * P.gyr ** 2) - 1) < 1e-9 && Math.abs(v1 / P.vWalk - 1) < 0.05 && Math.abs(m.vx) < 0.1 && th < 0.9); }   // 0.9 を超えると倒れた扱い。車輪で止まる機体は 48 度まで反る
{ const w = play('v:7', { enter: false }), s = w.st; s.todo = []; const go = n => { for (let f = 0; f < n; f++) { S.fullHp(w, 256); frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); } }; go(60);
  const at = [s.camL + 280, s.my(S.groundAt(w.m.x, w.m.y)) - 16]; s.todo.push({ k: 0x38, x: at[0], y: at[1], at, sub: 0 }); go(1); const e = s.act.find(q => q.k7 === 0x38); let lo = 0, hi = 0, v = 0, off = 0;
  for (let f = 0; f < 900; f++) { go(1); const d = (e.x - e.home) / S.PXM; lo = Math.min(lo, d); hi = Math.max(hi, d); v = Math.max(v, Math.abs(e.vx) / S.PXM / 60); if (f > 60) off = Math.max(off, Math.abs(e.y - S.groundAt(e.x, e.y) - 16 * S.PXM) / S.PXM); }
  say('戦車：置き場から ' + lo.toFixed(0) + '〜' + hi.toFixed(0) + ' px を行き来、いちばん速い ' + v.toFixed(2) + ' px／f、地面からのずれ ' + off.toFixed(1) + ' px', lo < -40 && lo > -56 && hi > 40 && hi < 56 && v < 0.64 && v > 0.55 && off < 1);
  const v0 = e.vx, hp = e.hp; S.shove(e, e.x, e.y, 30000, 0); say('戦車（' + e.car.M + ' kg）を 30000 N·s で押すと ' + (e.vx - v0).toFixed(2) + ' m/s 速くなる', Math.abs(e.vx - v0 - 1) < 1e-9 && e.hp === hp); }
console.log(out.join('\n')); console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
