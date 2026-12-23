// 物理の機体の出方（検証 352。試作 379）：出す側は位置と速さだけを渡し、足もとが地面より上なら宙に、着いているか埋まっていれば立って出る（sim.js の stepSuit）。node tests/suit_enter.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
// 1. 全部の面を 40 秒流し、出た機体が次の 1 f に大きく動かない（前は真下の地面へ移っていた）
{ const bad = [], n = {}; let N = 0;
  for (const st of ['v:1', 'v:6', 'v:7', 'v:9', 'v:12', 'v:13', 'l:1', 'l:2', 'l:4b', 'l:5', 'l:6a', 'l:6b', 'l:6c']) { const w = play(st, { enter: false }), s = w.st, seen = new Map(); w.ghost = 1;
    for (let f = 0; f < 40 * 60 && !s.clear; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1, jump: f % 200 < 30 });
      for (const e of w.enemies) { if (!e.w || e.hp <= 0) continue; const y = e.w.m.y, q = seen.get(e); if (!q) { seen.set(e, { y, f }); N++; if (e.w.m.feet[0].st === 'AIR') n[st] = (n[st] || 0) + 1; }
        else if (q.f === f - 1) { const d = Math.abs(y - q.y) / S.PXM; if (d > 6) bad.push(st + ' ' + e.type + '/' + (e.pset || '') + ' ' + d.toFixed(0) + ' px'); } } } }
  say(!bad.length && N > 50, '出た機体 ' + N + ' 機、次の 1 f に 6 px より多く動いた物 ' + (bad.join('・') || 'なし') + '。宙に出た数 ' + JSON.stringify(n)); }
// 2. 種類 68：中心が、飛ぶ機体（6A）の中心の 15 px 下に出る（$82:D73D が位置を表 $83:C17F だけ動かしてから $84:C5A3 で出す。プ。〔訂正 試作 496〕前は 0 とした。検証 352.2 の読み落とし）
{ const w = play('v:12', { enter: false }), s = w.st; let r = null; w.ghost = 1;
  for (let f = 0; f < 40 * 60 && !r; f++) { w.m.hp = w.m.hpMax; const fly = w.enemies.filter(e => e.type === 'v12fly').map(e => [e, e.y]); frame(w, { mx: 1 });
    const d = w.enemies.find(e => e.pset === 'v104' && e.w); if (d) { const q = fly.find(z => z[0].drop); r = q && (d.w.m.feet[0].y + 24 * S.PXM - q[1]) / S.PXM; } }
  say(r != null && Math.abs(r + 15) < 6, '種類 68 の中心と飛ぶ機体の中心の縦の差 ' + (r == null ? 'なし' : r.toFixed(1)) + ' px（原作 −15）'); }
// 3. 山なりの弾の機体：弧の高さと、いちばん上までに進む横が原作と同じ（上へ 2 px/f・左へ 1 px/f・重さ $1587 → 高さ 23.8 px・横 23.8 px）。速さだけを見る（操縦は横の速さを変える）
{ const { px: PX } = S.gameUnits('l'), w = play('l:4b'), q = L1.kit.v0(-1, 2), top = q.vy0 ** 2 / (2 * S.getG()) / PX, side = -q.vx0 * q.vy0 / S.getG() / PX, want = 4 / 2 / L1.kit.G_ORIG;
  let e = null; w.ghost = 1; w.st.rate = 0; const K = L1.kit; e = K.spawn(w, w.st, 'lob'); const got = e && Math.abs(e.vx0 - q.vx0) < 1e-9 && Math.abs(e.vy0 - q.vy0) < 1e-9;
  say(got && Math.abs(top - want) < 0.5 && Math.abs(side - want) < 0.5, '山なりの弾の機体の初めの速さ：弧の高さ ' + top.toFixed(1) + '・横 ' + side.toFixed(1) + ' px（原作 ' + want.toFixed(1) + '・' + want.toFixed(1) + '）'); }
// 4. 2 面目の撃たない味方：画面の縦 9（中心）から落ちてくる
{ const w = play('l:2'), s = w.st, K = L1.kit, [x, y] = K.lotPx(s, 'ally2b'), e = K.ally(w, 'lyally', [x, y], s), sy = s.my(e.y + e.cy) - s.camT; frame(w, {}); const y0 = e.w.m.y, air = e.w.m.feet[0].st === 'AIR'; for (let f = 0; f < 30; f++) frame(w, {});
  say(Math.abs(sy - 9) < 0.01 && air && e.w.m.y < y0 - 0.5, '2 面目の撃たない味方：出た縦 ' + sy.toFixed(1) + '（原作 9）、30 f で ' + ((y0 - e.w.m.y) / K_PX()).toFixed(1) + ' px 落ちた'); }
function K_PX() { return S.gameUnits('l').px; }
