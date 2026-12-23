// 敵の武器（計画 2026-12-12 の段階 3。試作 191）：ヴァルケンの敵メカ（種類 10）を自機の前に置き、撃つ間合いと傷を見る。
//   原作（ヴァルケン解析 21・40・41。プ）：5 フレーム目に 1 発、そのあと 112・12・12 フレームの間合い（136 フレームに 3 発）。弾 2.5 px／f、威力 6。向いている側だけ、角度は横から約 45° まで
//   一式（w.enArms）：同じ拍子で VULCAN を 1 発（威力 18、8 px／f）
const S = require('../src/sim.js'); const dt = 1 / 240;
function run(kit, distPx, dyPx) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; w.enArms = kit;
  for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
  const g = S.groundAt(m.x + distPx * S.PXM, m.y + 5); w.enemies = [{ type: 'suit', x: m.x + distPx * S.PXM, y: g, hp: 1e9, hp0: 1e9, vgun: '93D1', pilot: () => ({ mx: 0, jump: false }) }];   // 歩かせない（間合いだけを見るため）
  if (dyPx) { m.y += dyPx * S.PXM; m.feet.forEach(f => { f.y += dyPx * S.PXM; }); }
  const seen = new Set(), t = []; let lost = 0, hits = 0;
  for (let i = 0; i < 240 * 10; i++) { const h0 = m.hp; S.step(w, { aimX: m.x + 30, aimY: m.y }, dt); if (dyPx) { m.vy = 0; }
    for (const s of w.shots) if (!s.own && !seen.has(s)) { seen.add(s); t.push(Math.round(i / 4)); }
    if (m.hp < h0) { hits++; lost += (h0 - m.hp) / w.dmgJ; } m.hp = Math.max(m.hp, 10 * w.dmgJ); }   // 傷は作品の単位で数える
  const gaps = t.slice(1).map((v, k) => v - t[k]);
  return '弾 ' + t.length + '（最初 ' + (t[0] ?? '—') + ' f、間 ' + [...new Set(gaps)].join('・') + ' f）、当たり ' + hits + '、1 発の傷 ' + (hits ? (lost / hits).toFixed(1) : '—'); }
console.log('原作：自機の前 60 px：' + run(false, 60, 0));
console.log('原作：自機の前 300 px（256 px より遠い）：' + run(false, 300, 0));
console.log('一式：自機の前 60 px：' + run(true, 60, 0));
// 押す力（ユーザーの決定 2026-12-16。試作 192）：パンチは 500 kg × 10 m/s ＝ 5000 N·s で相手を押し、殴った側も同じだけ押し返される。光（E-CN）は押さない
function push(kind) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m;
  if (kind === 'punch') { m.wv = S.valkenArms(); m.wv.cur = 3; } else if (kind === 'vu3') { m.wv = S.valkenArms(); m.wv.cur = 0; m.wv.lv[0] = 3; } else if (kind === 'mg120') { m.wv = S.l2Arms(); m.wv.cur = 0; } else if (kind === 'sg') { m.wv = S.l2Arms(); m.wv.cur = 2; } else { m.wv = S.leynosArms(); m.wv.slots = [kind === 'ecn' ? 12 : 1]; m.wv.cur = 0; }
  for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
  const fr = S.frame(m), g = S.groundAt(fr.muz[0] + 4 * S.PXM, m.y + 5), en = { type: 'suit', x: fr.muz[0] + (kind === 'punch' ? 6 : 30) * S.PXM, y: g, hp: 1e9, hp0: 1e9, pilot: () => ({ mx: 0, jump: false }) }; w.enemies = [en];
  for (let i = 0; i < 120; i++) S.step(w, { aimX: en.x, aimY: en.w ? en.w.m.y : fr.muz[1] }, dt);   /* 腕を相手の胴体へ向けておく（試作 218 から） */
  const ev0 = en.w.m.vx, mv0 = m.vx; let hitAt = -1; const h0 = en.hp;
  for (let i = 0; i < 240; i++) { S.step(w, { fire: i < 2, aimX: en.x, aimY: en.w.m.y }, dt);   /* 相手の胴体の真ん中をねらう（試作 218 から、弾は胴体の形にだけ当たる。脚の間は抜ける） */ if (hitAt < 0 && en.hp < h0) { hitAt = i; break; } }
  return hitAt < 0 ? '当たらず' : '相手の横の速さ ' + (en.w.m.vx - ev0 >= 0 ? '+' : '') + (en.w.m.vx - ev0).toFixed(2) + ' m/s、撃った側 ' + (m.vx - mv0 >= 0 ? '+' : '') + (m.vx - mv0).toFixed(2) + ' m/s'; }
console.log('パンチ（ヴァルケン）：' + push('punch') + '（5000 N·s ÷ 5240 kg ＝ 0.95 m/s。足の摩擦で少し減る）');
console.log('E-CN（光、レイノス）：' + push('ecn') + '（押さない）');
console.log('LG-GUN（比べ、レイノス）：' + push('lg'));
console.log('バルカン L3（ヴァルケン。反動 1400 N·s ÷ 5240 kg ＝ 0.27 m/s）：' + push('vu3'));   // 案 A：当たって押す運動量 ＝ 反動（2026-12-16）
console.log('MG-120（レイノス2。反動 840 N·s ÷ 5240 kg ＝ 0.16 m/s）：' + push('mg120'));
console.log('SG-V20（レイノス2。1 発の反動 2100 N·s。同じ相手には 1 回だけ当たり、粒 1 つの運動量 131 N·s で押す）：' + push('sg'));   // 案 B（2026-12-16）
