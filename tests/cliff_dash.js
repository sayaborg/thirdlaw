// 崖へダッシュで走り出す時、床を離れるまで速さを保つ。node tests/cliff_dash.js
//  車輪の速さの限り roadCap が、崖の下の床を「続きの坂」と見ると、縁の手前で歩きの半分まで勝手に減速する（ヴァルケンは 5 m/s、レイノス2 は 8.5 m/s に落ちた）
//  計画を追う敵は、計画の位置を体へ置き直して差が 0 になった拍にも、計画の向きへ押し続ける（離すとダッシュが切れて歩きへ戻る）
const S = require('../src/sim.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '}${t}`); };
for (const set of ['valken', 'l2', 'l2b3', 'l2duel2'].concat(Object.keys(S.PSETS).filter(k => /^gh/.test(k)))) for (const deep of [2, 4, 15, 60]) for (const dir of [1, -1]) {
  S.setWorld(S.G0); S.setSolids([[-60, 60, 0, -80], [-1e4, -60, -deep, -80], [60, 1e4, -deep, -80]]);
  const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = -50 * dir; m.y = m.P.hStand - m.P.hip[1]; for (const f of m.feet) f.x += m.x; let v = 0, top = 0;
  for (let i = 0; i < 240 * 12 && m.x * dir < 59.5; i++) { S.step(w, { mx: dir, dash: true, aimX: m.x + 50 * dir, aimY: m.y }, 1 / 240); v = m.vx * dir; top = Math.max(top, v); }
  say(m.x * dir >= 59.5 && v > 0.95 * top, `${set} ${dir > 0 ? '右' : '左'} 深さ ${deep} m：縁で ${v.toFixed(1)}、最高 ${top.toFixed(1)} m/s`); }
{ S.setWorld(S.G0); const m = S.newWorld(S.PSETS.l2duel2).m; for (const v of [6, -6]) { m.vx = v; const p = S.chasePad(m, [v, 0], [0, 0], true); say(p.mx === Math.sign(v), `差が 0 の拍に押す向き ${p.mx}（計画 ${v} m/s）`); } }
process.exit(bad ? 1 : 0);
