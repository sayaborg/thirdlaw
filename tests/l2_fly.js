// レイノス2 の飛ぶ敵の動き（検証 15・20 章。試作 237）
//  R14 宇宙の小さい敵：各軸 3 px／f で止まり、1 f の速さの変化は各軸 2/16 以下、自機のまわりを回りこむ
//  R3・R4 大きな飛ぶ艇：自機の方へ 0.25 px／f² で寄り、8 px／f で止まり、通りこしてから止まって 60〜240 f 待つ
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.step(w, 1 / 60); m.hp = m.hpMax; if (f) f(i); w.shots = w.shots.filter(o => o.own); } };   // 敵の弾は見たあとで消す
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
for (const [n, h, name] of [[26, '60A013C', 'R14'], [24, '60A05D4', 'R3']]) {
  S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = VS.init(w, n); w.ghost = 1; let e = null, t = 0;
  for (let k = 0; k < 400 && !e; k++) { const o = (s.d.l2.sp || []).concat(s.d.l2.en || []).find(q => q[7] === h); run(w, 30); e = s.act.find(q => q.h === h && q.hp > 0); if (!e && o && k === 0) { w.m.x = s.X(o[0] - 150); } }
  if (!e) { say(false, name + '：出なかった'); continue; }
  e.hp = e.hp0 = 1e9; const U = 1 / S.PXM; let vmax = 0, dmax = 0, far = 0, near = 1e9, stops = [], st = 0, px = e.x, pvx = null;
  run(w, 1200, () => { const vx = (e.x - px) * U; px = e.x; vmax = Math.max(vmax, Math.abs(vx)); if (pvx !== null) dmax = Math.max(dmax, Math.abs(vx - pvx)); pvx = vx; const d = Math.abs(e.x - w.m.x) * U; far = Math.max(far, d); near = Math.min(near, d);
    if (e.mv === 'stop') st++; else if (st) { stops.push(st); st = 0; } });
  if (name === 'R14') say(vmax <= 3 + 1e-9 && vmax > 2.5 && dmax <= 2 / 16 + 1e-9, name + '：20 秒で横の速さの最大 ' + vmax.toFixed(2) + ' px／f（原作 3）、1 f の変化の最大 ' + dmax.toFixed(3) + '（原作 2/16）、自機からの横 ' + near.toFixed(0) + '〜' + far.toFixed(0) + ' px');
  else say(vmax <= 8 + 1e-9 && stops.length > 0 && stops.every(v => v >= 60 && v <= 240), name + '：20 秒で横の速さの最大 ' + vmax.toFixed(2) + ' px／f（原作 8 まで）、止まった長さ ' + stops.join('・') + ' f（原作 60〜240）、自機からの横 ' + near.toFixed(0) + '〜' + far.toFixed(0) + ' px');
}
// 試合の 2 人目（R12[1]。検証 23 章）：弾の出る所は機体から腕に沿って (−12〜＋19, ＋7〜＋14) px を腕の向きで回した所、弾の向きは腕の向き（自機の方）のまま
{ S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = VS.init(w, 23); w.ghost = 1; s.round = 1; run(w, 400, () => {}); const e = s.foe;
  if (!e || e.duel !== 1) say(false, '試合の 2 人目が出なかった');
  else { e.hp = e.hp0 = 1e9; e.ph = 'shoot'; e.gn = 60; const pts = [];   // 撃つ組を始めさせる（組の長さ 60 f）
    const m = w.m; let bad = 0;
    run(w, 70, () => { for (const b of w.shots) if (!b.own && !b.seen) { b.seen = 1; const dx = m.x - e.x, th = Math.atan2(m.y - e.y, Math.abs(dx)), f = Math.sign(dx) || 1, c = Math.cos(th), sn = Math.sin(th), ox = (b.x - e.x) / S.PXM * f, oy = (b.y - e.y) / S.PXM;
      const u = ox * c + oy * sn, v = ox * sn - oy * c; pts.push([u, v]); const da = Math.abs(Math.atan2(b.vy, b.vx * f) - th); if (da > 0.05) bad++; } });
    const U = pts.map(p => p[0]), V = pts.map(p => p[1]), r = pts.length >= 30 && Math.min(...U) >= -12.5 && Math.max(...U) <= 19.5 && Math.min(...V) >= 6.5 && Math.max(...V) <= 14.5 && bad === 0;
    say(r, '試合の 2 人目：' + pts.length + ' 発、出る所 前 ' + Math.min(...U).toFixed(1) + '〜' + Math.max(...U).toFixed(1) + ' px・腕の下 ' + Math.min(...V).toFixed(1) + '〜' + Math.max(...V).toFixed(1) + ' px（原作 −12〜＋19・＋7〜＋14）、向きが腕と違う弾 ' + bad); } }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
