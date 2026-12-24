// 試作：面の坂を歩きながら短く跳んだ時の高さ px（検証 642 章。実機は slopehop.py）。使い方：node slopehop_stage.js 面 始めの横:縦 right|left 押す横[,…] [押す f 数 10]（地図の px。縦は面の少し上）
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, P, D, Q] = process.argv, d = D === 'right' ? 1 : -1, HO = +(process.argv[6] || 10);
for (const at0 of Q.split(',').map(Number)) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, [X, Y] = P.split(':').map(Number), up = m.y - A.groundAt(m.x, m.y), step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); }, at = () => [s.mx(m.x), s.my(m.y)];
  put(w, s.X(X), A.groundAt(s.X(X), s.Y(Y)) + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 90; f++) step({});
  const T = [at()]; for (let f = 0; f < 600 && (T[T.length - 1][0] - at0) * d < 0; f++) { step({ mx: d }); T.push(at()); } const z = T.length - 1, g = (A.groundAt(m.x, m.y) - A.groundAt(m.x - d * 2, m.y + 2)) / 2;
  let re = 0, k = null, y0 = 0, top = 0, vy = 0; for (let f = 0; f < 240; f++) { step({ mx: d, jump: f < HO, jumpPressed: f === 0 }); const y = at()[1]; if (k === null && A.inAir(m)) { k = f; y0 = y; vy = m.vy; } if (k !== null) { if (!A.inAir(m)) { re = 1; break; } top = Math.max(top, y0 - y); if (m.vy < 0) break; } }
  console.log(id, '横', T[z][0].toFixed(0), '縦', T[z][1].toFixed(0), D, '傾き', g.toFixed(2), k === null ? '跳ばない' : '高さ ' + top.toFixed(1) + ' 離れる速さ ' + vy.toFixed(1) + ' m/s 押してから ' + k + ' f' + (re ? ' 上がる間に坂へ着いた' : '')); }
