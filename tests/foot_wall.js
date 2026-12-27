// 床の上で計画を追う機体は、上がれない壁の手前で止まり、ぶつかって倒れない。上がれる段は止まらずに越える。node tests/foot_wall.js
//  計画は点で、壁の前でぴたりと止まる。体は止まるのに長さが要るので、chasePad は止まれなくなる前に押すのをやめる（しない版では、20 m/s ほどで壁に当たって後ろへ倒れた）
const S = require('../src/sim.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '}${t}`); };
for (const set of ['l2hum', 'l2duel1', 'l2duel2', 'l2duel3', 'l2duel5']) for (const high of [0.8, 3, 3.8, 6, 20]) for (const run of [30, 60, 120]) for (const dir of [1, -1]) {
  S.setWorld(S.G0); const top = [run, 1e4, high, -50]; S.setSolids([[-1e4, 1e4, 0, -50], dir > 0 ? top : [-1e4, -run, high, -50]]);
  const w = S.newWorld(S.PSETS[set]), m = w.m, wall = high > m.P.stepMax; let tilt = 0, x = 0;
  for (let i = 0; i < 240 * 15; i++) { x = Math.min(run, x + 40 / 240);   // 計画：40 m/s で壁まで行って、そこで止まる
    S.step(w, { ...S.chasePad(m, [x < run || !wall ? 40 * dir : 0, 0], [wall ? x * dir - m.x : 0, 0], true), dash: true, aimX: m.x + 30 * dir, aimY: m.y }, 1 / 240);
    if (m.x * dir < run + 5) tilt = Math.max(tilt, Math.abs(m.th)); }
  const gap = run - m.x * dir; say(tilt < 1.2 && (wall ? gap > 0 && gap < 12 : gap < 0), `${set} ${dir > 0 ? '右' : '左'} 高さ ${high} m・助走 ${run} m：壁まで ${gap.toFixed(1)} m、傾きの最大 ${tilt.toFixed(2)}`); }
process.exit(bad ? 1 : 0);
