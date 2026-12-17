// レイノス 1 面目の地形を、自機で左から右へ渡れるかを見る（歩くだけ／詰まったら跳ぶ／詰まったら噴射して跳ぶ）。
// 試作 189 で作り直した（docs/handoff/leynos1-walk-drift.md）：
//   前は敵を出したまま 1 回だけ動かしていた。噴射で跳ぶと機体が回り、弾が 1 発当たる時刻が 1/240 秒ずれるだけで行き先が変わるので、物差しにならなかった。
//   今は (1) 地形だけ（敵を出さない）で、歩き出しを 1/240 秒ずつずらした 8 通り。(2) 参考として、敵ありの 8 通り（着いた数と、撃破された数）。
const S = require('../src/sim.js'); const L1 = require('../src/leynos1.js'); const dt = 1 / 240, N = 8;
const { play } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function one(jw, en, k) { const w = play('l:1'), s = w.st, m = w.m; let down = 0, tilt = 0, lastx = m.x, maxpx = 0, jumps = 0, pj = false, jt = 0, n = 0, tMax = 0;
  for (let t = 0; t < 150; t += dt, n++) { let jump = false; if (jw && jt > 0) { jump = true; jt -= dt; }
    S.step(w, { mx: n > 240 + k ? 1 : 0, walk: true, jump, jumpPressed: jump && !pj, aimX: m.x + 30, aimY: m.y }, dt); if (en) L1.step(w, dt); else L1.cam(w); pj = jump;
    if (!isFinite(m.x) || !isFinite(m.th)) return { bad: 1, px: maxpx }; if (m.downT > 0) down += dt; tilt = Math.max(tilt, Math.abs(S.wrap(m.th)));
    const px = s.mx(m.x); if (px > maxpx + 1) { maxpx = px; tMax = t; }
    if (n % 240 === 0) { if (t > 2 && m.x - lastx < 0.5 && jw && jt <= 0) { jt = jw; jumps++; } lastx = m.x; }
    if (en && m.hp <= 0) return { dead: 1, px: maxpx, t };
    if (px > s.W - 40) return { ok: 1, t, jumps, down, tilt, px };
    if (t - tMax > 40) break; }   // 40 秒、先へ進まなければ打ち切る
  return { px: maxpx, jumps, down, tilt }; }
const rng = a => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? '' + lo : lo + '〜' + hi; };
function line(name, jw, en) { const r = []; for (let k = 0; k < N; k++) r.push(one(jw, en, k)); const ok = r.filter(q => q.ok), dead = r.filter(q => q.dead), rest = r.filter(q => !q.ok && !q.dead);
  console.log(name + '：右端に着いた ' + ok.length + '／' + N + (ok.length ? '（' + rng(ok.map(q => Math.round(q.t))) + ' 秒）' : '') + (dead.length ? '、撃破された ' + dead.length + '（進んだ所 px ' + rng(dead.map(q => Math.round(q.px))) + '）' : '')
    + (rest.length ? '、着かなかった ' + rest.length + '（進んだ所 px ' + rng(rest.map(q => Math.round(q.px))) + '）' : '') + (r.some(q => q.bad) ? '、異常あり' : '')
    + (en ? '' : '、傾きの最大 ' + Math.round(Math.max(...r.map(q => (q.tilt || 0) * 57.3))) + '°、倒れていた時間 ' + rng(r.map(q => +(q.down || 0).toFixed(0))) + ' 秒')); }
console.log('地形だけ（敵なし。歩き出しを 1/240 秒ずつずらした ' + N + ' 通り。地図の幅 3840 px）');
line('  歩くだけ', 0, 0); line('  詰まったら跳ぶ（0.4 秒）', 0.4, 0); line('  詰まったら噴射して跳ぶ（1.5 秒）', 1.5, 0);
console.log('参考：敵あり（同じ ' + N + ' 通り。耐久力が尽きたら打ち切り）');
line('  詰まったら噴射して跳ぶ（1.5 秒）', 1.5, 1);
