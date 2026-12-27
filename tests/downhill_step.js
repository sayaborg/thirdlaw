// 急な下り坂を歩いて下る時、踏み出した足が床に着くか。傾き 4 通り、歩く長さ 5 通り。踏み出した足が着けずに宙へ離れた数を、着いた数と比べる
//  一歩の先を平らな床の歩幅で決めると、急な坂では脚の届かない所を狙い、足が着かずに滑り落ちる
const S = require('../src/sim.js'), DT = 1 / 240, MISS = 0.1; let bad = 0;
for (const [set, game] of [['valken', 'v'], ['leynos', 'l'], ['l2', 'l2']]) { S.setWorld(S.G0, game); let on = 0, miss = 0;
  for (const k of [0.5, 0.6, 0.7, 0.8]) { S.setSolids([[-300, 300, 300 * k, -900, 0, -300 * k, 300 * k]]);
    for (let i = 0; i < 5; i++) { const w = S.newWorld(S.PSETS[set]), m = w.m;
      for (let t = 0; t < (3.4 + i * 0.37) / DT; t++) { const was = m.feet.map(f => f.st); S.step(w, { mx: -1, aimX: m.x - 50, aimY: m.y }, DT);
        m.feet.forEach((f, j) => { if (was[j] !== 'SW') return; if (f.st === 'AIR') miss++; else if (f.st !== 'SW') on++; }); } } }
  const ok = miss <= (on + miss) * MISS; if (!ok) bad++;
  console.log(`${ok ? 'OK' : 'NG'} ${set}：踏み出した足が着いた ${on} 回、着けずに離れた ${miss} 回（${MISS * 100}% まで）`); }
process.exit(bad ? 1 : 0);
