// 段の角へ胴から降りた機体が、段の中にある脚を押し出す力で跳ね飛ばないか。node tests/corner_land.js
//  足は、真上が段の中の床には着けない（sim.js の、宙の足が着く決まり）。段の高さ・横の速さ・始めの横の位置・傾きを変えて落とし、始めの速さと落ちた高さで出せる速さを越えて上へ飛んだ数を見る
const S = require('../src/sim.js'), dt = 1 / 60;
let bad = 0;
for (const set of ['valken', 'leynos', 'v88', 'lysuit']) { let n = 0, up = 0, top = 0;
  for (const h of [2.5, 3, 3.5, 4]) for (const vx of [-8, -6, -4, -2]) for (let x = 0; x <= 3; x += 0.25) for (const th of [-0.2, 0, 0.2]) {
    S.setSolids([[-60, 60, 0, -20], [-20, 0, h, 0]]); const w = S.newWorld(S.PSETS[set]), m = w.m, dy = h + m.P.hStand + 0.5 - m.y;
    m.x += x; m.y += dy; for (const f of m.feet) { f.x += x; f.y += dy; f.st = 'AIR'; } m.vx = vx; m.vy = -6; m.th = th; n++;
    const vMax = Math.sqrt(vx * vx + 36 + 2 * S.getG() * (h + 0.5)); let v = 0;   // 始めの速さと、落ちた高さの分をすべて上へ向けた速さ
    for (let f = 0; f < 180; f++) { S.step(w, { mx: 0, aimX: m.x + 9, aimY: m.y }, dt); v = Math.max(v, m.vy); }
    top = Math.max(top, v); if (v > vMax) up++; }
  console.log((up ? 'NG  ' : 'ok  ') + set + '：段の角へ落として跳ね飛んだ ' + up + '/' + n + ' 回、上向きの最高 ' + top.toFixed(1) + ' m/s'); if (up) bad++; }
process.exit(bad ? 1 : 0);
