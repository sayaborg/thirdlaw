// 転倒と跳びの速さ（設計の見直し 59・60）
//  1. 倒れた機体は、床を滑る間に自分で速くならない（脚の付け根の端で止める力積を胴体に返していなかった時は、敵の機体が 10 → 54 m/s になった）
//  2. ダッシュ（車輪）から跳ぶ速さは、立ちから跳ぶ速さ × 機体の dashJump（レイノス2 だけ 0.69〜0.75。検証 327.4・328。ほかは 1）
const S = require('../src/sim.js'), DT = 1 / 240; let ok = true;
const world = k => { S.setWorld(9.8); S.setSolids([[-1e6, 1e6, 0, -50]]); return S.newWorld(S.PSETS[k]); };
{ let worst = 0, name = '', n = 0;
  for (const k of ['valken', 'leynos', 'l2', 'suit', 'shield', 'ptype'].filter(q => S.PSETS[q])) for (const dir of [-1, 1]) for (const v0 of [5, 10, 15, 25]) {
    const w = world(k), m = w.m; for (let i = 0; i < 240; i++) S.step(w, { mx: 0 }, DT);
    m.vx = v0 * m.facing; S.topple(m, dir); let top = 0;
    for (let i = 0; i < 2400 && !(m.getup > 0); i++) { S.step(w, { mx: 0 }, DT); top = Math.max(top, Math.abs(m.vx)); }
    n++; if (top - v0 > worst) { worst = top - v0; name = `${k}・${dir > 0 ? '前' : '後ろ'}・${v0} m/s`; } }
  const good = worst < 3; ok = ok && good;
  console.log(`${good ? 'ok  ' : 'NG  '}倒れて滑る間の速さの増え：最大 ${worst.toFixed(1)} m/s（${name || 'なし'}。${n} 通り。3 未満）`); }
{ const jump = (k, dash) => { const w = world(k), m = w.m; let v = null;
    for (let i = 0; i < 8 * 240 && v === null; i++) { const j = i >= 960 && !m.jump && i < 965; S.step(w, { mx: dash ? 1 : 0, dash, walk: true, jump: j, jumpPressed: j }, DT); if (m.ev.includes('liftoff')) v = m.vy; } return v; };
  for (const k of ['valken', 'leynos', 'l2', 'l2b2', 'l2b4', 'l2b7']) { const a = jump(k, false), b = jump(k, true), want = S.PSETS[k].dashJump, good = Math.abs(b / a - want) < 0.08; ok = ok && good;
    console.log(`${good ? 'ok  ' : 'NG  '}${k}：立ち ${a.toFixed(1)}・ダッシュ ${b.toFixed(1)} m/s、比 ${(b / a).toFixed(2)}（値 ${want.toFixed(2)}）`); } }
if (!ok) process.exitCode = 1;
