// レイノス2 の武器（L2WPN、段階 4-1）を 1 つずつ撃って、原作の測り方（解析 49）と同じ数を出す
//  押し続け（hold）の武器は押し続け、押すたびの武器は 4 フレームおき（2 フレーム押して 2 フレーム離す）に 10 秒。数えるのは撃った回数・間（f）・込め直し（f）・1 回の弾の数
//  あわせて、銃口から 40 px の的（耐久力 99999）を 1 回撃って減った量（ミサイルは 3 秒待つ）と、撃った側の速さの変わり（反動）
const S = require('../src/sim.js'), dt = 1 / 240;   // 画面と同じ 1 フレーム 4 歩
const stepF = (w, inp) => { for (let i = 0; i < 4; i++) S.step(w, inp, dt); };
const mode = xs => { const c = {}; let b = null; for (const x of xs) { c[x] = (c[x] || 0) + 1; if (b === null || c[x] > c[b]) b = x; } return b; };
for (const nm in S.L2WPN) { const q = S.L2WPN[nm]; if (q.fill || q.k === 'vs') continue;   // V-SHIELD と力が戻る武器は別に見る（レーザーは tests/l2_laser.js、PUNCH・SCREEN は tests/l2_guard.js）
  S.setWorld(S.G0, 'l2'); S.setEnemies([]); let w = S.newWorld(), m = w.m; S.setGame(w, 'l2'); m.wv = S.l2Arms([nm]);
  for (let i = 0; i < 60; i++) stepF(w, { aimX: m.x + 30, aimY: m.y });
  const fr = [], per = []; let n0 = 0;
  for (let f = 0; f < 600; f++) { const on = q.hold ? true : (f % 4) < 2; const old = new Set(w.shots); stepF(w, { fire: on, aimX: m.x + 30, aimY: m.y }); const k = w.shots.filter(s => s.own && !old.has(s)).length; if (k > 0) { fr.push(f); per.push(k); } }
  const gaps = fr.slice(1).map((f, i) => f - fr[i]), iv = mode(gaps), big = gaps.filter(g => g > 1.5 * iv);
  // 的を撃つ
  S.setWorld(S.G0, 'l2'); w = S.newWorld(); m = w.m; S.setGame(w, 'l2'); m.wv = S.l2Arms([nm]); for (let i = 0; i < 60; i++) stepF(w, { aimX: m.x + 30, aimY: m.y });
  const F0 = S.frame(m), en = { type: 'tgt', x: F0.muz[0] + 40 * S.gameUnits('l2').px, y: F0.muz[1], hp: 99999, hb: S.pxBoxes([1.5, 3], 1) }; w.enemies = [en]; const vx0 = m.vx;
  stepF(w, { fire: true, aimX: en.x, aimY: en.y }); const dv = m.vx - vx0; for (let i = 0; i < 180; i++) stepF(w, { aimX: en.x, aimY: en.y });
  console.log(nm + '：' + (q.hold ? '押し続け' : '押すたび') + '、10 秒で ' + fr.length + ' 回、間 ' + iv + ' f、込め直し ' + (big.length ? mode(big) : '—') + ' f、1 回の弾 ' + mode(per) + '、40 px の的の減り ' + Math.round(99999 - en.hp) + '、撃った側 ' + dv.toFixed(2) + ' m/s'); }
