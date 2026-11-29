// 無重力の測定：押す・止まる・反動。node tests/zerog.js
const S = require('../src/sim.js'); S.setWorld(9.8); S.setGravity(0); S.setSolids([]);
const DT = 1 / 240, P = S.P;
function mk(vx, aimDeg) { const w = S.newWorld(); const m = w.m; m.feet.forEach(f => f.st = 'AIR'); m.y = 100; m.vx = vx || 0; m.aim = (aimDeg || 0) * Math.PI / 180; w.turret.on = false; w.turret.dead = 1e9; return w; }
const inp = o => Object.assign({ mx: 0, my: 0, jump: false, jumpPressed: false, crouch: false, dash: false, fire: false, cannon: false, aimX: null, aimY: null }, o);
console.log('-- 止まった状態から 1 秒押す（照準 水平）');
for (const [n, mx, my] of [['前', 1, 0], ['後ろ', -1, 0], ['上', 0, 1], ['下', 0, -1], ['前上', 1, 1], ['後ろ上', -1, 1], ['前下', 1, -1], ['後ろ下', -1, -1]]) {
  const w = mk(0, 0); let th = 0; for (let i = 0; i < 240; i++) { S.step(w, inp({ mx, my }), DT); th = Math.max(th, Math.abs(w.m.th)); }
  console.log(`${n}: 速度 (${w.m.vx.toFixed(1)}, ${w.m.vy.toFixed(1)}) m/s  傾きの最大 ${(th * 180 / Math.PI).toFixed(1)}°  噴いた量 ${(w.m.zgImp / 1000).toFixed(0)} kN·s`);
}
console.log('-- 32 m/s から自動で止まる');
for (const [dir, v0] of [['前へ流れている', 32], ['後ろへ流れている', -32]]) for (const a of [0, 45, 90]) {
  const w = mk(v0, a); let t = 0, x0 = w.m.x; w.m.zgImp = 0;
  while (t < 20 && Math.abs(w.m.vx) > 0.3) { S.step(w, inp({}), DT); t += DT; }
  console.log(`${dir} 照準 ${a}°: ${t.toFixed(2)} 秒, ${Math.abs(w.m.x - x0).toFixed(0)} m, 噴いた量 ${(w.m.zgImp / 1000).toFixed(0)} kN·s, 傾き ${(w.m.th * 180 / Math.PI).toFixed(1)}°`);
}
console.log('-- 反動（入力なし、自動で止める）');
{ const w = mk(0, 0); let vmax = 0, thmax = 0; for (let i = 0; i < 720; i++) { S.step(w, inp({ fire: true }), DT); vmax = Math.max(vmax, Math.abs(w.m.vx)); thmax = Math.max(thmax, Math.abs(w.m.th)); }
  console.log(`バルカン 3 秒: 流される速さの最大 ${vmax.toFixed(2)} m/s, 傾きの最大 ${(thmax * 180 / Math.PI).toFixed(1)}°, 位置のずれ ${w.m.x.toFixed(2)} m`); }
{ const w = mk(0, 0); let vmax = 0, thmax = 0, tb = null; for (let i = 0; i < 720; i++) { S.step(w, inp({ cannon: i === 0 }), DT); vmax = Math.max(vmax, Math.abs(w.m.vx)); thmax = Math.max(thmax, Math.abs(w.m.th)); if (i > 30 && tb === null && Math.abs(w.m.th) < 0.02 && Math.abs(w.m.om) < 0.05) tb = i * DT; }
  console.log(`主砲 1 発: 流される速さの最大 ${vmax.toFixed(2)} m/s, 傾きの最大 ${(thmax * 180 / Math.PI).toFixed(1)}°, 姿勢が戻るまで ${tb === null ? '3 秒以上' : tb.toFixed(2) + ' 秒'}`); }
{ const w = mk(0, 0); let bad = 0; for (let i = 0; i < 240 * 30; i++) { const k = Math.floor(i / 97); S.step(w, inp({ mx: [0, 1, -1, 1, 0, -1][k % 6], my: [1, 0, -1, 1, -1, 0][k % 5], fire: k % 3 === 0 }), DT); if (!isFinite(w.m.x) || Math.abs(w.m.th) > 1.2) bad++; }
  console.log('乱れた入力 30 秒: 異常 ' + bad + ' 回, 最後の速さ ' + Math.hypot(w.m.vx, w.m.vy).toFixed(1) + ' m/s'); }
