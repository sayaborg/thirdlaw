// 敵の武器（計画 2026-12-12 の段階 3。試作 191）：ヴァルケンの敵メカ（種類 10）を自機の前に置き、撃つ間合いと傷を見る。
//   原作（ヴァルケン解析 21・40・41。プ）：5 フレーム目に 1 発、そのあと 112・12・12 フレームの間合い（136 フレームに 3 発）。弾 2.5 px／f、威力 6。向いている側だけ、角度は横から約 45° まで
//   一式（w.enArms）：同じ拍子で VULCAN を 1 発（威力 18、8 px／f）
const S = require('../src/sim.js'); const dt = 1 / 240;
function run(kit, distPx, dyPx) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; w.turret.on = false; w.turret.dead = 1e9; w.enArms = kit;
  for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
  const g = S.groundAt(m.x + distPx * S.PXM, m.y + 5); w.enemies = [{ type: 'suit', x: m.x + distPx * S.PXM, y: g, hp: 1e9, hp0: 1e9, vgun: 1, pilot: () => ({ mx: 0, jump: false }) }];   // 歩かせない（間合いだけを見るため）
  if (dyPx) { m.y += dyPx * S.PXM; m.feet.forEach(f => { f.y += dyPx * S.PXM; }); }
  const seen = new Set(), t = []; let lost = 0, hits = 0;
  for (let i = 0; i < 240 * 10; i++) { const h0 = m.hp; S.step(w, { aimX: m.x + 30, aimY: m.y }, dt); if (dyPx) { m.vy = 0; }
    for (const s of w.shots) if (!s.own && !seen.has(s)) { seen.add(s); t.push(Math.round(i / 4)); }
    if (m.hp < h0) { hits++; lost += h0 - m.hp; } m.hp = Math.max(m.hp, 10); }
  const gaps = t.slice(1).map((v, k) => v - t[k]);
  return '弾 ' + t.length + '（最初 ' + (t[0] ?? '—') + ' f、間 ' + [...new Set(gaps)].join('・') + ' f）、当たり ' + hits + '、1 発の傷 ' + (hits ? (lost / hits).toFixed(1) : '—'); }
console.log('原作：自機の前 60 px：' + run(false, 60, 0));
console.log('原作：自機の前 300 px（256 px より遠い）：' + run(false, 300, 0));
console.log('一式：自機の前 60 px：' + run(true, 60, 0));
