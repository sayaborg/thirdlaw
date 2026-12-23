// 試作：場面 7 で噴射器を切り離してから、どこに着いてどこで止まるか（検証 472.2）。押し方ごとに 1 行。使い方：node v7land_proto.js
const { play, frame } = require('../../../tests/world.js'), V = 60 * 0.14;
for (const [name, inp] of Object.entries({ 'なし': {}, '左': { mx: -1 }, '左＋跳ぶ（噴射）': { mx: -1, jump: true }, '跳ぶ（噴射）': { jump: true }, '右': { mx: 1 } })) {
  const w = play('v:7'), s = w.st, m = w.m; w.ghost = true; let cut = 0, land = null, tilt = 0, stop = null, fell = 0, still = 0;
  for (let f = 0; f < 2100; f++) { frame(w, cut ? { ...inp, jumpPressed: inp.jump && f === cut + 1 } : {}); m.hp = m.hpMax; if (!s.cruise && !cut) cut = f; if (!cut) continue;
    if (!land && m.feet.some(q => q.st !== 'AIR')) land = [s.f - 1211, s.mx(m.x), s.my(m.y), m.vx / V, -m.vy / V]; if (m.fallen) fell++; if (land) tilt = Math.max(tilt, Math.abs(m.th) * 57.3);
    still = land && Math.abs(m.vx) < 0.3 * V && m.feet.some(q => q.st !== 'AIR') ? still + 1 : 0; if (still === 20 && !stop) stop = [s.f - 1211, s.mx(m.x)]; }
  const r = a => a && a.map(v => +v.toFixed(1)).join(', '); console.log(name, '| 着いた（切り離しから f, 横, 縦, 速さ px/f）', r(land), '| 止まった（f, 横）', r(stop), '| 着いてからの傾きの最大', tilt.toFixed(0) + '°', '倒れていた f', fell); }
