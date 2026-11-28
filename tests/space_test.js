// 無重力の試験場の測定（段階 A）。数値を変えたら、前と後を比べる。
const S = require('../src/sim.js'), { ARENA, arenaSolids } = require('../src/arena.js');
S.setSolids(arenaSolids()); const dt = 1 / 240, DEG = Math.PI / 180; let ng = 0;
const empty = rocks => Object.assign({}, ARENA, { rocks: rocks || [], start: [ARENA.w / 2, ARENA.h / 2] });
// 照準：肩から見て e [度] 上、遠くの点（機体が動いても向きが変わらないように毎回置き直す）
const aim = (m, e) => { const sh = S.frame(m).sho; return { aimX: sh[0] + Math.cos(e * DEG) * 400, aimY: sh[1] + Math.sin(e * DEG) * 400 }; };
const run = (w, T, inp, each) => { const m = w.m; for (let t = 0; t < T - 1e-9; t += dt) { const i = typeof inp === 'function' ? inp(t) : inp; S.step(w, Object.assign(aim(m, i.e || 0), i), dt); if (each) each(t + dt, m); } };
const check = (ok, msg) => { if (!ok) { ng++; console.log('  NG ' + msg); } };

console.log('-- 1. 止まった状態から 1 秒押す（照準 0°）');
for (const [n, mx, my] of [['前', 1, 0], ['後ろ', -1, 0], ['上', 0, 1], ['下', 0, -1], ['前上', 1, 1], ['前下', 1, -1], ['後ろ上', -1, 1], ['後ろ下', -1, -1]]) {
  const w = S.newSpaceWorld(empty()), m = w.m; let mt = 0; run(w, 1, { mx, my }, () => { mt = Math.max(mt, Math.abs(m.th)); });
  const v = Math.hypot(m.vx, m.vy), off = Math.atan2(m.vy, m.vx) - Math.atan2(my, mx);
  console.log(`${n}\t速度 ${v.toFixed(2)} m/s（横 ${m.vx.toFixed(2)} 縦 ${m.vy.toFixed(2)}）  向きのずれ ${(Math.atan2(Math.sin(off), Math.cos(off)) / DEG).toFixed(2)}°  回った角度 最大 ${(mt / DEG).toFixed(3)}°  噴いた量 ${(m.used / 1000).toFixed(0)} kN·s`);
  check(mt < 0.5 * DEG, n + ' で回った'); check(Math.abs(Math.sin(off)) < 0.01, n + ' で向きがずれた');
}

console.log('-- 1b. 左向き（照準を左へ）でも同じ速さが出て、回らないこと');
{ const aimL = m => { const sh = S.frame(m).sho; return { aimX: sh[0] - 400, aimY: sh[1] }; }; let o = '';
  for (const [n, mx, my, ref] of [['前（左）', -1, 0, 23.44], ['後ろ（右）', 1, 0, 14.23], ['上', 0, 1, 18.19], ['下', 0, -1, 8.63]]) {
    const w = S.newSpaceWorld(empty()), m = w.m; let mt = 0;
    for (let t = 0; t < 0.5; t += dt) S.step(w, aimL(m), dt); // まず左を向く
    for (let t = 0; t < 1 - 1e-9; t += dt) { S.step(w, Object.assign(aimL(m), { mx, my }), dt); mt = Math.max(mt, Math.abs(m.th)); }
    const v = Math.hypot(m.vx, m.vy); o += `${n} ${v.toFixed(2)} m/s  `; check(Math.abs(v / ref - 1) < 0.01 && mt < 0.5 * DEG && m.facing === -1, n + ' が右向きと合わない'); }
  console.log(o); }

console.log('-- 1c. 上へ 10 m/s で流れているときに、前を 1.5 秒押す（横の流れも止める 切／入）');
for (const drift of [false, true]) {
  const w = S.newSpaceWorld(empty()), m = w.m; w.driftStop = drift; m.vy = 10; let mt = 0, tz = null;
  run(w, 1.5, { mx: 1 }, t => { mt = Math.max(mt, Math.abs(m.th)); if (tz === null && Math.abs(m.vy) < 0.1) tz = t; });
  console.log(`${drift ? '入' : '切'}\t前の速度 ${m.vx.toFixed(2)} m/s  残った上への速度 ${m.vy.toFixed(2)} m/s  ${tz === null ? '' : `流れが止まるまで ${tz.toFixed(2)} 秒  `}回った角度 最大 ${(mt / DEG).toFixed(3)}°  噴いた量 ${(m.used / 1000).toFixed(0)} kN·s`);
  check(mt < 0.5 * DEG, '回った'); if (drift) check(Math.abs(m.vy) < 0.1, '流れが止まらない'); else check(Math.abs(m.vy - 10) < 0.01, '切なのに流れが変わった');
}

console.log('-- 2. 前へ 32 m/s から自動で止まる');
for (const e of [0, 45, 90]) {
  const w = S.newSpaceWorld(empty()), m = w.m; m.x = 10; m.vx = 32; const x0 = m.x, u0 = m.used; let tS = null, mt = 0;
  run(w, 8, { e }, t => { mt = Math.max(mt, Math.abs(m.th)); if (tS === null && Math.hypot(m.vx, m.vy) < 0.1) tS = { t, x: m.x - x0, u: m.used - u0 }; });
  console.log(`照準 ${e}°\t${tS ? `止まるまで ${tS.t.toFixed(2)} 秒  距離 ${tS.x.toFixed(1)} m  噴いた量 ${(tS.u / 1000).toFixed(0)} kN·s` : '止まらない'}  傾き 最大 ${(mt / DEG).toFixed(2)}°`);
  check(tS && tS.t < 5, '止まらない');
}

console.log('-- 3. 反動（照準 0°。回る角度は最大、姿勢が戻るまで ＝ 撃ち終わってから傾き 0.5° 未満に収まるまで）');
for (const [n, T, key] of [['バルカン 3 秒', 3, 'fire'], ['主砲 1 発', 0.02, 'cannon']]) for (const auto of [true, false]) {
  const w = S.newSpaceWorld(empty()), m = w.m; w.autoStop = auto; let mt = 0, vmax = 0, last = 0, n1 = 0;
  run(w, T, { [key]: true }, () => { mt = Math.max(mt, Math.abs(m.th)); vmax = Math.max(vmax, Math.hypot(m.vx, m.vy)); n1 += m.ev.filter(q => q === 'mg' || q === 'cannon').length; });
  const vEnd = Math.hypot(m.vx, m.vy);
  run(w, 5, {}, t => { mt = Math.max(mt, Math.abs(m.th)); vmax = Math.max(vmax, Math.hypot(m.vx, m.vy)); if (Math.abs(m.th) > 0.5 * DEG) last = t; });
  console.log(`${n}（${n1} 発）・自動で止める ${auto ? '入' : '切'}\t流される速さ 最大 ${vmax.toFixed(2)} m/s（撃ち終わり ${vEnd.toFixed(2)}、5 秒後 ${Math.hypot(m.vx, m.vy).toFixed(2)}）  回る角度 最大 ${(mt / DEG).toFixed(2)}°  姿勢が戻るまで ${last.toFixed(2)} 秒`);
  check(last < 3, '姿勢が戻らない');
}

console.log('-- 4. 岩に当たる（半径 4 m の止まった岩へ、前を押したまま当たり、当たったら離す。岩の中心から 2.5 m 上にずらして当てる）');
for (const auto of [true, false]) {
  const A = empty([{ x: 70, y: 31.1, r: 4 }]), w = S.newSpaceWorld(A), m = w.m; w.autoStop = auto; m.x = 62; m.vx = 10; let t0 = null, last = 0, mt = 0, tEnd = 0, vHit = 0;
  run(w, 10, () => ({ mx: t0 === null ? 1 : 0 }), t => { if (t0 === null) vHit = Math.hypot(m.vx, m.vy); if (t0 === null && m.dbg.touch) t0 = t; if (m.dbg.touch) tEnd = t; if (t0 !== null) { mt = Math.max(mt, Math.abs(m.th)); if (Math.abs(m.th) > 0.5 * DEG || Math.abs(m.om) > 0.02) last = t; } });
  const rk = w.rocks[0];
  console.log(`自動で止める ${auto ? '入' : '切'}\t${t0 === null ? '当たらない' : `当たる速さ ${vHit.toFixed(1)} m/s  当たってから姿勢が戻るまで ${(last - t0).toFixed(2)} 秒（触れていた時間 ${(tEnd - t0).toFixed(2)} 秒）  傾き 最大 ${(mt / DEG).toFixed(1)}°  10 秒後の速度 ${Math.hypot(m.vx, m.vy).toFixed(2)} m/s  岩の速度 ${Math.hypot(rk.vx, rk.vy).toFixed(3)} m/s`}`);
  check(t0 !== null, '当たらない'); if (auto) check(last - t0 < 5, '姿勢が戻らない'); if (auto) check(Math.hypot(m.vx, m.vy) < 0.1, '止まらない');
}

console.log('-- 5. 答え合わせ（回す力 0 で出せる最大の力 [kN]。かっこ内は設計側の線形計画の値。±3% 以内）');
const REF = { '前': [0, [122.8, 122.8, 123.4]], '後ろ': [180, [74.1, 67.8, 60.1]], '上': [90, [95.4, 79.4, 104.4]], '下': [-90, [45.2, 40.4, 36.2]], '前上 45°': [45, [99.5, 113.7, 129.4]], '後ろ下 45°': [-135, [41.1, 36.6, 31.7]] };
let worst = 0;
for (const k in REF) { let o = k + '\t';
  [0, 45, 90].forEach((e, i) => { const r = S.allocThrust(REF[k][0] * DEG, 1e9, 0, e * DEG), F = Math.hypot(r.F[0], r.F[1]) / 1000, d = F / REF[k][1][i] - 1; worst = Math.max(worst, Math.abs(d));
    o += `照準 ${e}°: ${F.toFixed(1)}（${REF[k][1][i]}、${(d * 100 >= 0 ? '+' : '') + (d * 100).toFixed(1)}%） `; check(Math.abs(d) < 0.03, k + ' ' + e + '° が合わない'); check(Math.abs(r.tq) < 1, '回す力が残った'); });
  console.log(o); }
console.log(`差の最大 ${(worst * 100).toFixed(1)}%`);
console.log(ng ? `NG ${ng} 件` : 'ok'); process.exit(ng ? 1 : 0);
