// 平らな長い床の上に載った坂へ、横を押したまま走りこんでも倒れないか（検証 644 章、設計の見直し 167）。
//  地図の箱は重なっている（床の箱の上に坂の箱）。始めの位置を 10 通りずらして、倒れた回数の合計で決める
const S = require(process.env.SIM || '../src/sim.js'), PX = S.PXM; let ng = 0;
const hill = (k, h, a = 40) => { const b = a + h / k; return [[-1e4, 1e4, 0, -50], [a, b, 0, -50, 0, 0, h], [b, b + 8, h, -50], [b + 8, b + 8 + h / k, 0, -50, 0, h, 0]]; };
S.setWorld(S.G0);
for (const [set, dash, k, h, most] of [['valken', 0, 1, 4.5, 0], ['valken', 1, 1, 4.5, 1], ['valken', 1, 0.5, 4.5, 0], ['leynos', 0, 1, 6, 1], ['leynos', 0, 0.5, 6, 0], ['leynos', 0, 2, 6, 3], ['l2', 0, 1, 6, 1], ['l2', 1, 0.5, 6, 0]]) { let bad = 0, far = 0;
  for (let i = 0; i < 10; i++) { S.setSolids(hill(k, h)); const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = i * 0.7; m.y = m.P.hStand - m.P.hip[1];
    for (let t = 0; t < 8 * 240 && !m.fallen; t++) S.step(w, { mx: 1, dash: !!dash, aimX: m.x + 50, aimY: m.y }, 1 / 240);
    if (m.fallen) bad++; else far += m.x; }
  const ok = bad <= most; if (!ok) ng++; console.log(ok ? 'ok ' : 'NG ', set, dash ? 'ダッシュ' : '歩き', '傾き', k, '倒れた', bad, '/ 10（', most, 'まで） 着いた所の平均', (far / Math.max(1, 10 - bad)).toFixed(0), 'm'); }

// 助走を伸ばして、速いダッシュのまま入る（車輪は、脚が受けきれる速さまで坂の手前で落とす。sim.js の roadCap）
for (const [set, most] of [['valken', 0], ['leynos', 0], ['l2', 0], ['l2b4', 0]]) for (const k of [0.25, 0.5, 1]) { let bad = 0, n = 0, fast = 0;
  for (const run of [40, 80, 160]) for (let i = 0; i < 10; i++) { S.setSolids(hill(k, 6, 40 + run)); const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = i * 0.7; m.y = m.P.hStand - m.P.hip[1]; n++;
    for (let t = 0; t < 12 * 240 && !m.fallen && m.x < 100 + run; t++) { S.step(w, { mx: 1, dash: true, aimX: m.x + 50, aimY: m.y }, 1 / 240); if (m.x < 40 + run) fast = Math.max(fast, m.vx); }
    if (m.fallen) bad++; }
  const ok = bad <= most; if (!ok) ng++; console.log(ok ? 'ok ' : 'NG ', set, '助走の長いダッシュ 傾き', k, '倒れた', bad, '/', n, '最高', fast.toFixed(0), 'm/s'); }

// 建物の番人。平地から15度の上りに入る。地図全体を上下に動かしても、足場に対する動きは同じ。
function climb(dir, floor, jump) {
  S.setWorld(S.G0);
  S.setEnemies([]);
  const top = floor + 197 * Math.tan(Math.PI / 12);
  const slope = dir > 0 ? [3, 200, top, floor - 100, 0, floor, top] : [-200, -3, top, floor - 100, 0, top, floor];
  S.setSolids([[dir > 0 ? -200 : -3, dir > 0 ? 3 : 200, floor, floor - 100], slope]);
  const w = S.newWorld(S.PSETS.lymech), m = w.m;
  m.y += floor;
  for (const foot of m.feet) foot.y += floor;
  let flew = false;
  for (let i = 0; i < 4 * 200; i++) {
    const press = jump && i === 4 * 120;
    S.step(w, { mx: dir, dash: true, jump: press, jumpPressed: press, aimX: m.x + 30 * dir, aimY: m.y }, 1 / 240);
    if (m.fallen || m.getup) throw Error('上り坂で転倒 ' + (i + 1) / 4 + ' f');
    if (m.ev.includes('liftoff')) flew = true;
  }
  if (flew !== jump || !(dir * m.x > 20)) throw Error('上り坂で前進・跳躍できません');
  return [m.x, m.y - floor, m.vx, m.vy, m.th];
}
for (const dir of [-1, 1]) for (const jump of [false, true]) {
  const reference = climb(dir, 0, jump);
  for (const y of [-50, 500]) {
    const moved = climb(dir, y, jump);
    if (!moved.every((v, i) => Math.abs(v - reference[i]) < 1e-5)) throw Error('地図の高さで走り方が変わりました');
  }
}
console.log('ok  建物の番人が左右の上り坂で転ばず、地図の高さによらず走って跳べる');
process.exit(ng ? 1 : 0);
