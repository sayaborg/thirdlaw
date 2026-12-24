// 坂を、撃ちながら（引数 0 なら撃たずに）歩く平均の速さ m/s：坂の途中に立ち止まり、8 秒、前へ歩きながら前へ撃つ（設計の見直し 158 の 3 章）。横の並びは坂の傾き（＋ が上り）
//  使い方：node tools/slope_fire.js [0]。版を比べる時は ROOT=版の根（絶対の道）
const R = process.env.ROOT || require('path').resolve(__dirname, '..'), S = require(R + '/src/sim.js'), { play } = require(R + '/tests/world.js');
for (const st of ['v:1', 'l:1', 'l2:1']) { const { w, m } = (w => ({ w, m: w.m }))(play(st, { enter: false })), row = [];
  for (const g of [-1, -0.5, -0.35, -0.2, -0.125, -0.06, 0, 0.06, 0.125, 0.2, 0.35, 0.5, 1]) { S.setWorld(9.8); S.setSolids([g ? [-200, 400, Math.max(-200 * g, 400 * g), -500, 0, -200 * g, 400 * g] : [-200, 400, 0, -50]]);
    const w2 = S.newWorld(m.P), q = w2.m; q.kit = m.kit; q.wv = m.wv && JSON.parse(JSON.stringify(m.wv)); w2.kit = w.kit; q.hp = q.hpMax = 1e12; q.x = -50; q.y += S.groundAt(-50, 1e3) + 0.3;
    const run = (n, o) => { for (let i = 0; i < n; i++) S.step(w2, Object.assign({ aimX: q.x + 30, aimY: q.y }, o(i >> 2)), 1 / 240); }; run(240, () => ({ mx: 0 })); const x0 = q.x; run(1920, f => ({ mx: 1, fire: process.argv[2] !== '0' && f % 30 < 15 })); row.push(g + ' → ' + ((q.x - x0) / 8).toFixed(1)); }
  console.log(st + '　' + row.join('、')); }
