// 坂の上に倒れて落ちた機体が、坂をずり落ちながらでも起き始め、回りすぎて反対側へ倒れ直さずに立てるか。傾き 2 通り、倒れた角 8 通り、置く所 6 通り、左右
//  前は、止まるまで起き始めず、起き上がる勢いを止められずに倒れ直すことがあった
const S = require('../src/sim.js'), DT = 1 / 240, LATE = 4; let late = 0, n = 0;
for (const [set, game] of [['valken', 'v'], ['leynos', 'l'], ['l2', 'l2']]) { S.setWorld(S.G0, game);
  for (const k of [0.5, 1]) { const L = 30, T = []; S.setSolids([[-300, -L, k * L, -900], [-L, L, 0, -900, 0, k * L, -k * L], [L, 300, -k * L, -900]]);
    for (let q = 0; q < 8; q++) for (let p = 0; p < 6; p++) for (const dir of [1, -1]) { const w = S.newWorld(S.PSETS[set]), m = w.m, x = -20 + p * 0.7;
      Object.assign(m, { x, y: S.groundAt(x, 90) + 3, th: (1.3 + q * 0.25) * dir, facing: 1, lf: 1 }); for (const f of m.feet) Object.assign(f, { x, y: m.y - 1, st: 'AIR' });
      let t = 0, up = 0; for (; t < 12 / DT && up <= 60; t++) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, DT); up = Math.abs(S.wrap(m.th)) < 0.3 && S.planted(m) ? up + 1 : 0; }
      T.push((t - up) * DT); }
    T.sort((a, b) => a - b); const bad = T.filter(t => t > LATE).length; late += bad; n += T.length;
    console.log(`${set} 傾き ${k}：立つまで 中央 ${T[T.length >> 1].toFixed(1)} 秒・最長 ${T.at(-1).toFixed(1)} 秒、${LATE} 秒より長い ${bad} / ${T.length}`); } }
const ok = late <= n * 0.1; console.log(`${ok ? 'OK' : 'NG'} ${LATE} 秒より長い ${late} / ${n}（1 割まで。残りは坂を転がり落ちている間）`); process.exit(ok ? 0 : 1);
