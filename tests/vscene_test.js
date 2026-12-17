// ヴァルケンの残りの場面（地形だけ）：どの場面も始められて、自機が壁の中や地図の外に出ず、3 秒立っていられるかを見る
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
const { play } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
for (const [n, name] of VS.list()) { const w = play(VS.id(n)), s = w.st, m = w.m; let bad = '', x0 = s.mx(m.x), y0 = s.my(m.y);
  for (let t = 0; t < 3; t += dt) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); if (!isFinite(m.x) || !isFinite(m.y) || !isFinite(m.th)) { bad = '異常'; break; } }
  const px = s.mx(m.x), py = s.my(m.y), inMap = px > 0 && px < s.W && py > -40 && py < s.H + 40;
  console.log('場面 ' + n + '（' + name + '）：開始 px ' + Math.round(x0) + ',' + Math.round(y0) + ' → 3 秒後 ' + Math.round(px) + ',' + Math.round(py) + '、重力 ' + S.getG().toFixed(1) + '、足 ' + m.feet.map(f => f.st).join('/') + '、傾き ' + (S.wrap(m.th) * 57.3).toFixed(0) + '°' + (inMap ? '' : '、地図の外') + (bad ? '、' + bad : '')); }
