// 段のすぐ手前へ飛び降りた機体が、段に触れて跳ね上がらないか。段の高さ 4 通り、横の速さ 3 通り、落ちる速さ 4 通り、始めの高さ 10 通り
//  足が段の上へ乗った時に腰の目標の高さを前の床のままにしたり、一歩先の上がれない段を見落として足を掛けたりすると、跳ね上がる
const S = require('../src/sim.js'), DT = 1 / 240, HOP = 4; let hop = 0, n = 0;
for (const [set, game] of [['valken', 'v'], ['leynos', 'l'], ['l2', 'l2']]) { S.setWorld(S.G0, game); let bad = 0, max = 0, all = 0;
  for (const H of [1.5, 2, 2.5, 3]) { S.setSolids([[-300, 0, 0, -60], [0, 300, H, -60]]);
    for (const vx of [5, 10, 15]) for (const vy of [0, -3, -6, -10]) for (let q = 0; q < 10; q++) {
      const w = S.newWorld(S.PSETS[set]), m = w.m, dy = H - (m.y + m.P.hip[1]) + 0.2 + q * 0.35;   // 腰が段の上の面から 0.2 m 上
      Object.assign(m, { x: -3.5, y: m.y + dy, vx, vy }); for (const f of m.feet) Object.assign(f, { x: m.x, y: f.y + dy, st: 'AIR' });
      let up = 0; for (let t = 0; t < 0.75 / DT; t++) { const v = m.vy; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, DT); if (m.vy > v) up = Math.max(up, m.vy); }
      all++; if (up > HOP) bad++; max = Math.max(max, up); } }
  hop += bad; n += all; console.log(`${set}：跳ね上がる速さ 最大 ${max.toFixed(1)} m/s、${HOP} m/s をこえる ${bad} / ${all}`); }
const ok = hop <= n * 0.08; console.log(`${ok ? 'OK' : 'NG'} ${HOP} m/s をこえる ${hop} / ${n}（8% まで。残りは、胴の下の角か脚の途中が段の上の面へ押し出される時）`); process.exit(ok ? 0 : 1);
