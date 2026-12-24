// 転倒（設計の見直し 59・60）。ダッシュから跳ぶ高さは jump_height.js が見る（設計の見直し 73）
//  1. 倒れた機体は、床を滑る間に自分で速くならない（脚の付け根の端で止める力積を胴体に返していなかった時は、敵の機体が 10 → 54 m/s になった）
const S = require('../src/sim.js'), DT = 1 / 240; let ok = true;
const world = k => { S.setWorld(9.8); S.setSolids([[-1e6, 1e6, 0, -50]]); return S.newWorld(S.PSETS[k]); };
{ let worst = 0, name = '', n = 0;
  for (const k of ['valken', 'leynos', 'l2', 'suit', 'shield', 'ptype'].filter(q => S.PSETS[q])) for (const dir of [-1, 1]) for (const v0 of [5, 10, 15, 25]) {
    const w = world(k), m = w.m; for (let i = 0; i < 240; i++) S.step(w, { mx: 0 }, DT);
    m.vx = v0 * m.facing; S.topple(m, dir); let top = 0;
    for (let i = 0; i < 2400 && !(m.getup > 0); i++) { S.step(w, { mx: 0 }, DT); if (m.feet.every(f => f.st === 'AIR')) top = Math.max(top, Math.abs(m.vx)); }   // 体だけで滑る間を見る。足が着いて踏んばり直す間は、脚と車輪が押すので数えない（試作 549）
   
    n++; if (top - v0 > worst) { worst = top - v0; name = `${k}・${dir > 0 ? '前' : '後ろ'}・${v0} m/s`; } }
  const good = worst < 4;   // 倒す力そのものが 1.5 m/s 足す
  ok = ok && good;
  console.log(`${good ? 'ok  ' : 'NG  '}倒れて滑る間の速さの増え：最大 ${worst.toFixed(1)} m/s（${name || 'なし'}。${n} 通り。4 未満）`); }
if (!ok) process.exitCode = 1;
