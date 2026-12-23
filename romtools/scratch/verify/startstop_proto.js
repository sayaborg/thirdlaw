// 試作：面の始まりで、どこに着いてどこで止まるか（検証 473 章）。面ごと・押し方ごとに 1 行。使い方：node startstop_proto.js [面の名前…]
const { play, frame, GM } = require('../../../tests/world.js'), V = 60 * 0.14;
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['v:0', 'v:2', 'v:3', 'v:4', 'v:6', 'v:9', 'v:10', 'v:11', 'v:12', 'v:13', 'v:14', 'v:15', 'v:16', 'v:17', 'l:1', 'l:2', 'l:4b', 'l:5', 'l:6', 'l:7a', 'l:8a', 'l2:1', 'l2:2', 'l2:3', 'l2:4', 'l2:5', 'l2:6'];
const r = a => a && a.map(v => +v.toFixed(1)).join(', ');
for (const id of ids) for (const [name, inp] of [['なし', {}], ['左', { mx: -1 }], ['右', { mx: 1 }]]) { try {
  const w = play(id), s = w.st, m = w.m; w.ghost = true; let land = null, stop = null, tilt = 0, fell = 0, still = 0, hold = 0; const x0 = s.mx(m.x), y0 = s.my(m.y);
  for (let f = 0; f < 1500 && !stop; f++) { if (w.enter) hold = f; frame(w, w.enter ? {} : inp); m.hp = m.hpMax; const g = m.feet.some(q => q.st !== 'AIR');
    if (!land && g) land = [f, s.mx(m.x), s.my(m.y), m.vx / V, -m.vy / V]; if (!g && !stop && still === 0 && f - (land ? land[0] : f) > 60) land = null; if (m.fallen) fell++; if (land) tilt = Math.max(tilt, Math.abs(m.th) * 57.3);
    still = land && g && Math.abs(m.vx) < 0.3 * V ? still + 1 : 0; if (still === 20) stop = [f - 20, s.mx(m.x)]; if (name !== 'なし' && f > (land ? land[0] : 1e9) + 60) break; }
  console.log(id, name, '始め', r([x0, y0]), '| 着く（f, 横, 縦, 速さ）', r(land), '| 止まる', r(stop), '| 傾き', tilt.toFixed(0) + '°', '倒れ', fell, '| 60 f 後の横', name === 'なし' ? '' : s.mx(m.x).toFixed(0), '入る動きの終わり', hold); } catch (e) { console.log(id, name, e.message.slice(0, 80)); } }
