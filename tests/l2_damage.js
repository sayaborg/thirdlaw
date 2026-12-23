// レイノス2 の傷の決まり（レイノス2 解析 43）と、レイノスの爆発する弾（レイノス 解析 31）を、試作の中で確かめる。
//   1. MG-120 で耐久力 200 の的を撃ち、1 発ごとの減りを距離ごとに見る（原作：近 82・中 33・遠 12。近は出てから 0〜4 フレーム、中は 5〜7、遠は 8 から）
//   2. 敵の弾の記録（歩く機体 $06039114）の弾を、出てからのフレーム数を変えて自機に当て、減りを見る（原作：近 36・中 31・遠 6。耐久力 700 の単位）
const S = require('../src/sim.js'); const dt = 1 / 240, F = 1 / 60;
function mg(distPx) { S.setWorld(S.G0, 'l2'); S.setEnemies([]); const w = S.newWorld(), m = w.m; S.setGame(w, 'l2'); m.wv = S.l2Arms();   // 的の耐久力はレイノス2 の単位
  for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);   // 立たせる
  const fr = S.frame(m); const en = { type: 'tgt', x: fr.muz[0] + distPx * S.gameUnits('l2').px, y: fr.muz[1], hp: 200, hb: S.pxBoxes([0.6, 3], 1) }; w.enemies = [en]; const seen = [];
  for (let i = 0; i < 240 * 3 && en.hp > 0; i++) { const h0 = en.hp; S.step(w, { fire: true, aimX: en.x, aimY: en.y }, dt); m.x = m.x; if (en.hp < h0) seen.push(Math.round(h0 - en.hp)); }
  return seen; }
for (const d of [40, 100, 140]) { const r = mg(d); console.log('MG-120 で的（耐久力 200）を銃口から ' + d + ' px：1 発の減り ' + [...new Set(r)].join('・') + '、倒すまで ' + r.length + ' 発'); }
// 敵の弾：vscene の記録の表を通さずに、同じ形（威力 pw・種類 pt・境 wdB）の弾を当て、自機の装甲の表（L2ARMOR.me）で数える（〔試作 297〕前は撃つ時に数えた傷 dA を持たせた）。倍率（hurtK）はかけない
S.setWorld(S.G0, 'l2'); S.setEnemies([]);
const out = [];
for (const age of [0, 3, 10]) { const w = S.newWorld(), m = w.m; for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
  S.setGame(w, 'l2'); S.fullHp(w, 700); const me = require('../src/data.js').L2ARMOR.me; w.armOf = t => t === m ? me : null; w.shots.push({ x: m.x + 0.5, y: m.y, vx: -1, vy: 0, life: 1, big: 1, own: 0, pw: [457, 400, 114], pt: 0, wdB: [2, 4], age: age - 1 });
  const h0 = m.hp; for (let i = 0; i < 8; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt); out.push('出て ' + age + ' f：' + Math.round((h0 - m.hp) / w.dmgJ)); }
console.log('歩く機体の弾（式の値 近 24・中 21・遠 4。原作は止まった自機で ×24/16 の 36・31・6）：' + out.join('、'));
// 3. レイノスの爆発する弾（レイノス 解析 31）：GL は直撃で威力そのまま（5）＋爆発 2、150BZ は直撃で威力そのまま（5）、爆発の傷なし
{ for (const nm of ['GL', '150BZ']) { S.setWorld(S.G0, 'l2'); S.setEnemies([]); const w = S.newWorld(), m = w.m; m.wv = S.leynosArms();
    const id = S.LWPN.name.indexOf(nm); m.wv.slots = [id]; m.wv.cur = 0; for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
    const fr = S.frame(m), en = { type: 'tgt', x: fr.muz[0] + 30 * S.gameUnits('l2').px, y: fr.muz[1] - 0.5, hp: 1000, hb: S.pxBoxes([1.5, 3], 1) }; w.enemies = [en]; let hit = null;
    for (let i = 0; i < 240 * 2; i++) { S.step(w, { fire: i < 2, aimX: en.x, aimY: fr.muz[1] }, dt); } hit = (1000 - en.hp) / S.MG.dmg || null;   // 爆発は続く（〔試作 344〕前は一度に入れていたので、当たった拍だけを見ていた）
    console.log('レイノス ' + nm + '：1 発で的が減った量（威力の単位）' + (hit == null ? '当たらず' : hit.toFixed(1))); } }
// 4. レイノスの BURST（レイノス 解析 32。プ）：撃った向きに 6 px／f → 下へ 0.5 px／f（48 f）と斜め上へ（±2, −2）px／f をくり返し、10 秒で消える。4 フレームごとに重なった敵 1 つへ威力 1
{ S.setWorld(S.G0, 'l2'); S.setEnemies([]); const w = S.newWorld(), m = w.m; m.wv = S.leynosArms(); m.wv.slots = [14]; m.wv.cur = 0;
  for (let i = 0; i < 240; i++) S.step(w, { aimX: m.x + 30, aimY: m.y }, dt);
  for (let i = 0; i < 120; i++) S.step(w, { aimX: m.x + 30, aimY: m.y + 30 }, dt);   // 斜め上（45°）へ向けてから撃つ（水平に撃つと、下がって床に当たり 0.3 秒ほどで消える。原作も同じ）
  S.step(w, { fire: true, aimX: m.x + 30, aimY: m.y + 30 }, dt); const b = w.shots.find(q => q.path === 'bu'); const tr = []; let n = 0, alive = 0;
  for (let i = 0; i < 240 * 11 && b; i++) { S.step(w, { aimX: m.x + 30, aimY: m.y + 30 }, dt); if (w.shots.includes(b)) alive = i; if (i % 60 === 0 && i < 240 * 2) tr.push(Math.round(b.vx / (60 * S.LY_PX) * 10) / 10 + ',' + Math.round(b.vy / (60 * S.LY_PX) * 10) / 10); }
  console.log('レイノス BURST：斜め上へ撃って 1/4 秒ごとの速さ（px／f、上が＋。2 秒まで）' + tr.join(' ') + '、消えるまで ' + (alive / 240).toFixed(1) + ' 秒（地形に当たると早く消える）');
  const w2 = S.newWorld(), m2 = w2.m; m2.wv = S.leynosArms(); m2.wv.slots = [14]; m2.wv.cur = 0; for (let i = 0; i < 240; i++) S.step(w2, { aimX: m2.x + 30, aimY: m2.y }, dt);
  for (let i = 0; i < 120; i++) S.step(w2, { aimX: m2.x + 30, aimY: m2.y + 30 }, dt);
  const fr = S.frame(m2), en = { type: 'tgt', x: fr.muz[0], y: fr.muz[1], hp: 1000, hb: S.pxBoxes([40, 40], 1) }; w2.enemies = [en]; S.step(w2, { fire: true, aimX: m2.x + 30, aimY: m2.y + 30 }, dt); const t = [];
  for (let i = 0; i < 240; i++) { const h0 = en.hp; S.step(w2, { aimX: m2.x + 30, aimY: m2.y + 30 }, dt); if (en.hp < h0) t.push(i / 4); }
  console.log('レイノス BURST：とても大きい的（80 m 四方）に重ねて 1 秒：当たり ' + t.length + ' 回、1 回 ' + (t.length ? ((1000 - en.hp) / t.length / S.MG.dmg).toFixed(1) : '—') + '、間 ' + [...new Set(t.slice(1).map((v, k) => v - t[k]))].join('・') + ' フレーム'); }
// 最後に置く（vscene の面を作ると地形が変わるので、ほかの試験の後に）
{ const VS = require('../src/vscene.js'), w = S.newWorld(); VS.init(w, 21); const m = w.m, res = {};   // 自機の動きの状態で受ける傷の倍率（解析の検証 10.2）：式の値 24 の弾が、止まる 36・歩く 24・ダッシュ 24・空中 30、会心で 36
  for (const [st, f] of [['止まる', ['ST', 'ST']], ['歩く', ['SW', 'ST']], ['ダッシュ', ['RL', 'RL']], ['空中', ['AIR', 'AIR']]]) { m.feet.forEach((q, i) => { q.st = f[i]; }); const c = {}; for (let i = 0; i < 12800; i++) { const v = Math.round(w.hurtK(w, 24)); c[v] = (c[v] || 0) + 1; } res[st] = c; }
  const per = (c, v) => ((c[v] || 0) / 100).toFixed(1);
  console.log('受ける傷の倍率（式の値 24、12800 回。/128 の数）：' + Object.entries(res).map(([k, c]) => k + ' ' + JSON.stringify(c) + '（会心 ' + per(c, 36) + '）').join('、') + '（原作：止まる 36、歩く 24・会心 3、ダッシュ 24・会心 22、空中 30・会心 5）'); }
