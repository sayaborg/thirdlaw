// 物が撃つ弾の重さと反動（sim.js の slugKg・recoil）。node tests/foe_recoil.js
const S = require('../src/sim.js'); let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const world = game => { S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(); S.setGame(w, game); return w; };
// 敵の弾は、自機の標準の銃と、威力あたりの重さが同じ
{ const w = world('l'), q = S.foeShot(w, 0, 50, 2, 0, 1), v = S.LWPN.v[1] * S.gameUnits('l').vpf; say(near(q.kg, S.lwRecoil(1) / v), 'レイノス 威力 1 の弾 ' + q.kg.toFixed(2) + ' kg（LG-GUN と同じ）'); }
{ const w = world('v'), kg = d => S.foeShot(w, 0, 50, 2.5, 0, d).kg; say(near(kg(18), S.MG.j / S.MG.v) && near(kg(9), kg(18) / 2), 'ヴァルケン 威力 18 の弾 ' + kg(18).toFixed(2) + ' kg（VULCAN と同じ）、重さは威力に比例'); }
// 機体が宙で撃つと、弾と機体の運動量の合計は変わらない。撃つ所が重心から離れていれば回る。機体の速さを引いた分だけを受ける
for (const game of ['l', 'v']) { const w = world(game), b = S.newWorld().m; b.x = 0; b.y = 50; b.vx = 3; b.vy = 1; b.om = 0; const M = b.P.M, q = S.foeShot(w, b.x + 1, b.y + 1, 2, 0.5, 2, { by: { w: { m: b } } });
  const mass = S.trunkM ? S.trunkM(b) : M, px = mass * (b.vx - 3) + q.kg * (q.vx - 3), py = mass * (b.vy - 1) + q.kg * (q.vy - 1); say(near(px, 0) && near(py, 0), game + '：弾と機体の運動量の合計の差 ' + px.toFixed(6) + '・' + py.toFixed(6) + ' N·s'); }
{ const w = world('v'), e = { car: S.VCAR.jeep, x: 0, y: 1, vx: 0, vy: 0 }, q = S.foeShot(w, 0, 1, 2.5, 0, 18, { by: e }); say(near(e.vx * e.car.M, -q.kg * q.vx), '車は質点として受ける ' + e.vx.toFixed(3) + ' m/s'); }
// 光と、速さ 0 で放す弾は押さない
{ const w = world('l'), e = { car: S.VCAR.jeep, x: 0, y: 1, vx: 0, vy: 0 }; S.foeShot(w, 0, 1, 8, 0, 2, { by: e, light: 1 }); S.foeShot(w, 0, 1, 0, 0, 2, { by: e }); say(e.vx === 0 && e.vy === 0, '光と、速さ 0 で放す弾の反動 0'); }
process.exitCode = bad ? 1 : 0;
