// 崖から歩いて・ローラーで出る、壁ぎわを噴いて上がる（設計の見直し 72）：足は脚の届く所より下へ伸びない。node tests/ledge.js
//  前は、次の足を置く先を崖の下の床（60 m 下）にしていて、離れるまでの数拍、脚がそこまで伸びていた
const S = require('../src/sim.js'); let bad = 0;
for (const [n, dash] of [['valken', 0], ['valken', 1], ['leynos', 0], ['l2', 0], ['suit', 0]]) for (const deep of [6, 60]) {
  S.setSolids([[-1e4, 20, 0, -50], [20, 1e4, -deep, -deep - 30]]); const w = S.newWorld(S.PSETS[n]), m = w.m, P = m.P; let far = 0, air = 0, land = 0;
  for (let i = 0; i < 240 * 12 && !(air && land > 240); i++) { S.step(w, { mx: 1, dash: !!dash, aimX: null, aimY: null }, 1 / 240); const a = m.feet.every(f => f.st === 'AIR'); if (a && m.x > 15) air = 1; if (air && !a) land++;
    if (!air) for (const f of m.feet) far = Math.max(far, m.y - f.y); }
  const lim = P.lAir - P.hip[1] + 1.2, ok = air && land && far < lim; if (!ok) { bad++; process.exitCode = 1; }   // 1.2：届かない深さの余り 1 m と、腰の傾きの分
  console.log((ok ? 'ok  ' : 'NG  ') + n + (dash ? ' ローラー' : ' 歩き') + '、崖 ' + deep + ' m：足が胴の中心から下がった最大 ' + far.toFixed(1) + ' m（限り ' + lim.toFixed(1) + '）、宙へ離れた ' + !!air + '、着いた ' + !!land); }
// 壁ぎわを、上の計画を追って噴いて上がる：壁に張りついて止まらない（壁を向く側・背を向ける側の両方）
for (const n of ['l2', 'suit']) for (const face of [-1, 1]) {
  S.setSolids([[-1e4, 1e4, 0, -50], [-1e4, 0, 400, -50]]); const w = S.newWorld(S.PSETS[n]), m = w.m, P = m.P, aim = () => ({ aimX: m.x + face * 50, aimY: m.y }), dx = P.box[2] + 0.1 - m.x; m.x += dx; for (const f of m.feet) f.x += dx;
  for (let i = 0; i < 240; i++) S.step(w, { mx: 0, ...aim() }, 1 / 240); let y0 = 0, y1 = 0;
  for (let i = 0; i < 240 * 6; i++) { m.fuel = 1; S.step(w, { ...S.chasePad(m, [0, 5], [...S.bodyAt(m, 0, m.y + 40)].slice(0, 2).map((v, k) => v - [m.x, m.y][k])), jumpPressed: i === 0, ...aim() }, 1 / 240); if (i === 240 * 3) y0 = m.y; y1 = m.y; }
  const v = (y1 - y0) / 3, ok = v > 4; if (!ok) { bad++; process.exitCode = 1; } console.log((ok ? 'ok  ' : 'NG  ') + n + ' 壁ぎわ（向き ' + face + '）：4〜6 秒目に上がる速さ ' + v.toFixed(1) + ' m/s'); }
S.setSolids([[-1e6, 1e6, 0, -50]]); console.log(bad ? 'NG' : 'ok');
