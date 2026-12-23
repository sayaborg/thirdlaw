// 値の抜けの検査（CLAUDE.md の 5 番）：全部の値の組（PSETS）を、重力を替えて見る。undefined・NaN・基準の値（B）にある名前の抜け。
//  無限大は値として認める（2026-12-17、段階 4：浮く機体の組 lyfloat の燃料 fuelT は限り無し＝Infinity。コメントで値が消える事故は undefined か NaN になり、無限大にはならない）
//   node tests/psets_check.js        → 1 行ずつ「名前 ok」、最後に ok／NG
// 機体を選んだあとの値（newWorld(組) で機体が持つ複製）も見る。画面の側（耐久力・威力 1 あたりの J）は tests/page_smoke.js が見る。
const S = require('../src/sim.js');
const badVal = v => v === undefined || v === null || (typeof v === 'number' && Number.isNaN(v)) || (Array.isArray(v) && v.some(badVal));
function check(o) { const bad = Object.entries(o).filter(([k, v]) => badVal(v)).map(([k, v]) => k + '=' + (Array.isArray(v) ? '[' + v + ']' : v)); for (const k in S.B) if (!(k in o)) bad.push(k + ' が無い'); return bad; }
const GS = [1, 0.7, 0.5, 0.38, 0.17]; let ng = 0, names = null;
for (const g of GS) { S.setWorld(S.G0 * g); const ns = Object.keys(S.PSETS); names = names || ns; if (ns.join() !== names.join()) { console.log(g + ' G：値の組の並びが変わった', ns.join()); ng++; }
  for (const n of ns) { const bad = check(S.PSETS[n]); if (bad.length) { console.log(n + '（' + g + ' G）NG：' + bad.join('、')); ng++; } } }
console.log('値の組 ' + names.length + ' 個（' + names.join('・') + '）× 重力 ' + GS.length + ' 通り：' + (ng ? 'NG ' + ng + ' 件' : 'ok'));
let ng2 = 0; S.setWorld(S.G0);
for (const n of ['valken', 'leynos', 'l2'].concat(Object.keys(S.L2BODY).map(k => 'l2b' + k))) { const bad = check(S.newWorld(S.PSETS[n]).m.P); if (bad.length) { console.log('機体 ' + n + ' を選んだあとの P NG：' + bad.join('、')); ng2++; }
  const w = S.newWorld(); for (let i = 0; i < 240; i++) S.step(w, { mx: 1, walk: true, aimX: w.m.x + 30, aimY: w.m.y }, 1 / 240); const m = w.m;
  if (![m.x, m.y, m.vx, m.vy, m.th, m.om].every(isFinite)) { console.log('機体 ' + n + '：1 秒歩かせたら位置か速さが数でなくなった'); ng2++; } }
S.setWorld(S.G0);
console.log('機体を選んだあとの値（valken・leynos・l2 とレイノス2 の 8 機。1 秒歩かせる）：' + (ng2 ? 'NG ' + ng2 + ' 件' : 'ok'));
// レイノス2 の歩く機体の立つ高さ（足の裏から頭の上まで）と、原作の立ち絵の高さ px（検証 507.2。実）
let ng3 = 0; for (const [n, h] of [['l2', 37], ['l2r1', 36], ['l2r2', 43]]) { const P = S.PSETS[n], q = (P.hStand - P.hip[1] + P.head) / S.L2_PX, ok = Math.abs(q - h) < 1; if (!ok) ng3++; console.log((ok ? 'ok  ' : 'NG  ') + n + '：立つ高さ ' + q.toFixed(1) + ' px（原作の絵 ' + h + '）'); }
console.log(ng + ng2 + ng3 ? 'NG' : 'ok'); if (ng + ng2 + ng3) process.exitCode = 1;
