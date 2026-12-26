// ヴァルケンの敵の銃（検証 439。試作 476）：弾の出る所［前, 足もと（機体）か位置（ほか）から上］と傷が、原作の実と同じか。水平に向き合えば弾は水平に飛ぶか。撃てる向きの外では撃たないか
const S = require('../src/sim.js'), P = S.PXM; let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
const world = () => { S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(); w.game = 'v'; for (let i = 0; i < 240; i++) S.step(w, { aimX: w.m.x + 30, aimY: w.m.y }, 1 / 240); return w; };
const near = (a, b) => Math.abs(a - b) < 0.6;
// 原作（検証 439.2・439.3）：[組, 機体か, 右を向いた時の前, 左を向いた時の前, 上, 傷]。上は、中心から 3 px 上 ＋ 中心の高さ（物の ＋10。小さい機体 36・12・66 は 16 px、ほかは 24 px。検証 558・試作 603）
for (const [k, mech, fr, fl, up, dmg] of [['93D1', 1, 8, 8, 34, 10], ['A093', 1, 12, 12, 19, 6], ['A0C5', 1, 12, 12, 19, 8], ['C342', 1, 12, 12, 19, 18], ['C3B2', 1, 12, 12, 27, 18], ['C1E9', 1, 8, 8, 40, 18], ['BBB9', 1, 28, 28, 24, 8], ['AC9A', 1, 0, 0, 24, 8],
  ['C288', 0, 32, 32, 10, 18], ['A8FF', 0, 28, 28, 0, 8], ['AC1F', 0, 8, 8, 0, 2], ['C300', 0, 8, 8, 0, 18], ['F4C6', 0, 16, 16, -8, 6]]) { const R = S.VARM[k], got = [];
  for (const side of [1, -1]) { const w = world(), m = w.m, x = m.x - side * 100 * P, e = { x, y: mech ? m.y - (m.P.hStand - m.P.hip[1]) : m.y, face: side, vFace: side }; if (mech) { const b = S.newWorld().m; b.x = x; b.y = m.y; e.w = { m: b }; }
    const q = S.vFire(w, e, R); got.push(q ? [(q.x - e.x) / P * side, (q.y - e.y) / P, q.dmg, q.vy] : null);
    e.y += 200 * P; if (mech) e.w.m.y += 200 * P; if (S.vFire(w, e, R)) got.push('外でも撃つ'); }
  const [a, b] = got; say(got.length === 2 && a && b && near(a[0], fr) && near(b[0], fl) && near(a[1], up) && near(b[1], up) && a[2] === dmg && Math.abs(a[3]) < 1e-6, k + '：' + (a ? '前 ' + a[0].toFixed(0) + '・' + b[0].toFixed(0) + '、上 ' + a[1].toFixed(0) + '、傷 ' + a[2] : '撃たない') + '（原作 ' + fr + '・' + fl + '、' + up + '、' + dmg + '）'); }
// ねらわずに撃つ物の銃口
for (const [k, fr, fl, up] of [['A2AD', 12, 12, 32], ['A21B', 0, 24, 44], ['C736', 48, 48, 37]]) { const e = { x: 0, y: 0, w: { m: {} } }, a = S.vMuz(e, S.VARM[k], 1), b = S.vMuz(e, S.VARM[k], -1); say(near(a[0] / P, fr) && near(-b[0] / P, fl) && near(a[1] / P, up), k + '：前 ' + (a[0] / P).toFixed(0) + '・' + (-b[0] / P).toFixed(0) + '、上 ' + (a[1] / P).toFixed(0)); }
// 間合い（表から数えた f）
{ const at = k => { const e = {}, o = []; for (let f = 1; f <= 340; f++) if (S.tlist(e, S.VARM[k].beat)) o.push(f); return o.slice(0, 5).join('・'); }; const a = at('93D1'), b = at('BBB9'), c = at('C342'), d = at('F4C6');
  say(a === '5・117・129・141・253' && b === '5・165・177・337' && c === '16・136・148・268・280' && d.startsWith('63・127・191'), '間合い：種類 10 は ' + a + '、場面 5・6 は ' + b + '、種類 66 は ' + c + '、種類 78 は ' + d); }
// 向きへ撃つ砲（$82:E7D3。検証 442.2。試作 481）：渡した数の半分の長さの先から、半分の速さで、その向きへ
{ const w = world(), got = [[0, 0x48, 5], [64, 0x18, 5], [192, 0x30, 6]].map(([a, L, v]) => { const q = S.vGunAt(w, 0, 0, a, L, v, 1); return [q.x / P, q.y / P, q.vx / P / 60, q.vy / P / 60].map(n => +n.toFixed(2) + 0).join('/'); }).join(' ');
  say(got === '0/36/0/2.5 12/0/2.5/0 -24/0/-3/0', '砲身の先と速さ（横・上 px、px／f）：' + got + '（原作 36・12・24 px、2.5・2.5・3 px／f）'); }
// ねらう向き（$82:E8AA。検証 590.1。実：場面 8 の砲を 1 度ずつ）：横から 58〜123 度のうち、74〜79 度と 101〜106 度だけ 1 段横寄り、ほかは四捨五入
{ const off = []; for (let d = 58; d <= 123; d++) { const a = d * Math.PI / 180, q = S.dir32(Math.cos(a), Math.sin(a)), r = (Math.round((90 - d) / 11.25) * 8 + 256) % 256; if (q !== r) off.push(d); }
  say(off.join() === '74,75,76,77,78,79,101,102,103,104,105,106', '四捨五入と違う向きを返す角（度）：' + off.join() + '（原作 74〜79・101〜106）'); }
process.exit(bad ? 1 : 0);
