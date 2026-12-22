// レイノス2 の飛ぶ敵の動き（検証 15・20 章。試作 237）
//  R14 宇宙の小さい敵：各軸 3 px／f で止まり、1 f の速さの変化は各軸 2/16 以下、自機のまわりを回りこむ
//  R3・R4 大きな飛ぶ艇：自機の方へ 0.25 px／f² で寄り、8 px／f で止まり、通りこしてから止まって 60〜240 f 待つ
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame, fell } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; fell(w, '60A1CA8'); if (f) f(i); w.shots = w.shots.filter(o => o.own); } };   // 敵の弾は見たあとで消す。1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 43）
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
for (const [n, h, name] of [[26, '60A013C', 'R14'], [24, '60A05D4', 'R3']]) {
  const w = play(VS.id(n)), s = w.st; w.ghost = 1; let e = null, t = 0;
  for (let k = 0; k < 400 && !e; k++) { const o = (s.d.l2.sp || []).concat(s.d.l2.en || []).find(q => q[7] === h); run(w, 30); e = s.act.find(q => q.h === h && q.hp > 0); if (!e && o && k === 0) { w.m.x = s.X(o[0] - 150); } }
  if (!e) { say(false, name + '：出なかった'); continue; }
  e.hp = e.hp0 = 1e9; const U = 1 / S.PXM; let vmax = 0, dmax = 0, far = 0, near = 1e9, stops = [], st = 0, px = e.x, pvx = null;
  run(w, 1200, () => { const vx = (e.x - px) * U; px = e.x; vmax = Math.max(vmax, Math.abs(vx)); if (pvx !== null) dmax = Math.max(dmax, Math.abs(vx - pvx)); pvx = vx; const d = Math.abs(e.x - w.m.x) * U; far = Math.max(far, d); near = Math.min(near, d);
    if (e.mv === 'stop') st++; else if (st) { stops.push(st); st = 0; } });
  if (name === 'R14') say(vmax <= 3 + 1e-9 && vmax > 2.5 && dmax <= 2 / 16 + 1e-9, name + '：20 秒で横の速さの最大 ' + vmax.toFixed(2) + ' px／f（原作 3）、1 f の変化の最大 ' + dmax.toFixed(3) + '（原作 2/16）、自機からの横 ' + near.toFixed(0) + '〜' + far.toFixed(0) + ' px');
  else say(vmax <= 8 + 1e-9 && stops.length > 0 && stops.every(v => v >= 60 && v <= 240), name + '：20 秒で横の速さの最大 ' + vmax.toFixed(2) + ' px／f（原作 8 まで）、止まった長さ ' + stops.join('・') + ' f（原作 60〜240）、自機からの横 ' + near.toFixed(0) + '〜' + far.toFixed(0) + ' px');
}
// 任務 6 の R14（検証 206・208）：無重力の所では飛ぶ。要塞の中（重力のある所）では地面の段（試合の 1 人目と同じ行 HUM.d1）で歩き跳ぶ。物理の機体なので 1/240 秒ずつ進める
{ const w = play('l2:6'), s = w.st, m = w.m; w.ghost = 1; const ph = new Set(); let air = 0, gnd = 0, all = 0;
  for (let i = 0; i < 5000; i++) { for (let k = 0; k < 4; k++) S.step(w, { mx: (i % 900) < 700 ? 1 : 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 60); m.hp = m.hpMax; fell(w, '60A1CA8'); w.shots = w.shots.filter(o => o.own);
    for (const e of s.act) if (e.h === '60A013C' && e.hp > 0) { if (!s.gOn) { if (e.hum) air++; continue; } all++; if (e.plan) { gnd++; ph.add(e.plan.ph); } } }
  say(air === 0 && all > 0 && gnd >= all * 0.99 && ['walk', 'crouch', 'rise', 'land'].every(p => ph.has(p)), '任務 6 の R14：無重力の所で地面の段 ' + air + ' 拍、要塞の中で地面の段 ' + gnd + '／' + all + ' 拍（切りかえた拍だけ段が無い）、段 ' + [...ph].join('・')); }
// 試合の 2 人目（R12[1]。検証 23 章）：弾の出る所は機体から腕に沿って (−12〜＋19, ＋7〜＋14) px を腕の向きで回した所、弾の向きは腕の向き（自機の方）のまま
{ const w = play('l2:3'), s = w.st; w.ghost = 1; s.round = 1; run(w, 400, () => {}); const e = s.foe;
  if (!e || e.duel !== 1) say(false, '試合の 2 人目が出なかった');
  else { e.hp = e.hp0 = 1e9; Object.assign(e.plan, { ph: 'burst', t: 60 }); const pts = [];   // 撃つ組を始めさせる（足の段 burst 60 拍。〔試作 340〕前は操縦者の e.ph）
    const m = w.m; let bad = 0;
    run(w, 70, () => { for (const b of w.shots) if (!b.own && !b.seen) { b.seen = 1; const dx = m.x - e.x, th = Math.atan2(m.y - e.y, Math.abs(dx)), f = Math.sign(dx) || 1, c = Math.cos(th), sn = Math.sin(th), ox = (b.x - e.x) / S.PXM * f, oy = (b.y - e.y) / S.PXM;
      const u = ox * c + oy * sn, v = ox * sn - oy * c; pts.push([u, v]); const da = Math.abs(Math.atan2(b.vy, b.vx * f) - th); if (da > 0.05) bad++; } });
    const U = pts.map(p => p[0]), V = pts.map(p => p[1]), r = pts.length >= 30 && Math.min(...U) >= -12.5 && Math.max(...U) <= 19.5 && Math.min(...V) >= 6.5 && Math.max(...V) <= 14.5 && bad === 0;
    say(r, '試合の 2 人目：' + pts.length + ' 発、出る所 前 ' + Math.min(...U).toFixed(1) + '〜' + Math.max(...U).toFixed(1) + ' px・腕の下 ' + Math.min(...V).toFixed(1) + '〜' + Math.max(...V).toFixed(1) + ' px（原作 −12〜＋19・＋7〜＋14）、向きが腕と違う弾 ' + bad); } }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
