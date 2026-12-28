// 地形へ深く入った体が、挟まらず、はじき飛ばされずに外へ戻るか。node tests/ceil_stuck.js
//  体を、足が離れたまま、深さと傾きを変えて地形に重ねて置き、操作なしで 3 秒見る。地形は、面の地図と同じく小さな四角の並び
//  天井：斜めに下がる天井。体の高さの分だけ落ちてくれば ok。 境：上り坂と、その先の高い壁の境。体の中心が地形に入らず、速さが 40 m/s を超えなければ ok
const A = require('../src/sim.js'); A.setWorld(A.G0); let bad = 0;
const C = 2.24, N = 20, FLOOR = [-1e3, 1e3, -20, -50];
const ceil = s => [FLOOR, ...Array.from({ length: N }, (_, i) => { const x = i * C, y = 30 - x * s; return [[x, x + C, y + C, y - C * s, 0, undefined, undefined, undefined, y, y - C * s], [x, x + C, 60, y + C, 0]]; }).flat()];
const nook = s => [FLOOR, ...Array.from({ length: N }, (_, i) => { const x = i * C, y = x * s; return [[x, x + C, y + C * s, y, 0, y, y + C * s], [x, x + C, y, -50, 0]]; }).flat(), [N * C, N * C + 54, 80, -50, 0]];
for (const set of ['valken', 'leynos', 'l2']) for (const s of [0.5, 1]) for (const kind of ['天井', '境']) { let n = 0, ng = 0, top = 0;
  for (const th of [-1.2, -0.6, -0.3, 0, 0.3, 0.6, 1.2]) for (const d of [0, 0.3, 0.6, 0.9, 1.2]) for (const q of [0, 0.7, 1.4]) { A.setSolids(kind === '天井' ? ceil(s) : nook(s)); const w = A.newWorld(A.PSETS[set]), m = w.m, P = m.P;
    const x = kind === '天井' ? 15 + q : N * C - P.box[2] + q / 2, y = kind === '天井' ? 30 - x * s - P.box[3] + d : (N * C - P.box[2] * 2) * s - P.box[1] + 1.5 - d, dx = x - m.x, dy = y - m.y;
    m.x = x; m.y = y; m.th = th; for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } n++; let fast = 0, inside = false;
    for (let t = 0; t < 720; t++) { A.step(w, { mx: 0, aimX: m.x + 50, aimY: m.y }, 1 / 240); if (t < 240) fast = Math.max(fast, Math.hypot(m.vx, m.vy)); inside = !!A.solidAt(m.x, m.y); }
    top = Math.max(top, fast); if (inside || fast > 40 || kind === '天井' && !(m.y < y - P.hStand)) ng++; }
  if (ng) bad++; console.log(`${ng ? 'NG  ' : 'ok  '}${set} 傾き ${s} の${kind}：戻れない・飛ばされる ${ng} / ${n}、最高 ${top.toFixed(0)} m/s`); }
process.exit(bad ? 1 : 0);
