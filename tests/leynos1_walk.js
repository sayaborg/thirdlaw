// レイノス 1 面目の地形を、自機で左から右へ歩いて渡れるかを見る（跳ばずに歩くだけ／詰まったら跳ぶ）
const S = require('../src/sim.js'); const L1 = require('../src/leynos1.js'); const dt = 1 / 240;
function run(name, jumpWhenStuck) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = L1.init(w), m = w.m; let down = 0, tilt = 0, stuck = 0, lastx = m.x, maxpx = 0, jumps = 0, pj = false, jt = 0, bad = 0;
  const start = [Math.round(s.mx(m.x)), Math.round(s.my(m.y))];
  for (let t = 0; t < 150; t += dt) { let jump = false;
    if (jumpWhenStuck && jt > 0) { jump = true; jt -= dt; }
    S.step(w, { mx: t > 1 ? 1 : 0, walk: true, jump, jumpPressed: jump && !pj, aimX: m.x + 30, aimY: m.y }, dt); L1.step(w, dt); pj = jump;
    if (!isFinite(m.x) || !isFinite(m.th)) { bad = 1; break; } if (m.downT > 0) down += dt; tilt = Math.max(tilt, Math.abs(S.wrap(m.th))); maxpx = Math.max(maxpx, s.mx(m.x));
    if (Math.floor(t / dt) % 240 === 0) { if (t > 2 && m.x - lastx < 0.5) { stuck++; if (jumpWhenStuck && jt <= 0) { jt = jumpWhenStuck; jumps++; } } lastx = m.x; }
    if (s.mx(m.x) > s.W - 40) { console.log(name + '：右端まで ' + t.toFixed(0) + ' 秒、跳んだ回数 ' + jumps + '、進まなかった秒 ' + stuck + '、倒れていた時間 ' + down.toFixed(1) + ' 秒、傾きの最大 ' + (tilt * 57.3).toFixed(0) + '°、開始 px ' + start + '、最後のカメラ ' + Math.round(s.camL) + ',' + Math.round(s.camT)); return; } }
  console.log(name + '：右端に着かず。進んだ所 px ' + Math.round(maxpx) + '（地図の幅 ' + s.W + '）、最後 px ' + Math.round(s.mx(m.x)) + ',' + Math.round(s.my(m.y)) + '、跳んだ回数 ' + jumps + '、進まなかった秒 ' + stuck + '、倒れていた時間 ' + down.toFixed(1) + ' 秒' + (bad ? '、異常あり' : '')); }
run('歩くだけ', 0); run('詰まったら跳ぶ（0.4 秒）', 0.4); run('詰まったら噴射して跳ぶ（1.5 秒）', 1.5);
