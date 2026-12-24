// ボスの見た目と動きを実機とならべて見つけた違い（試作 645）
const { play, frame, put } = require('./world.js'), S = require('../src/sim.js'); let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'NG  ') + t); if (!c) bad++; };
{ // ステージ1：砲台の当たり（$83:9301）と、本体・砲台を吊るワイヤー。壊れた砲台は、体の絵が消えてワイヤーだけが上がり、戻ると体も戻る
  const w = play('v:0', { enter: false }), s = w.st, PX = S.GAME_U.v.px; w.ghost = 1; for (let x = 5150; x < 5450; x += 5) { put(w, s.X(x), s.Y(230)); frame(w, {}); }
  const g = s.guns[0], b = g.hb[0], n = [b[2] - b[0], b[3] - b[1]].map(v => Math.round(v / PX)); for (let i = 0; i < 300; i++) frame(w, {});
  g.hp = 0; S.felled(w, g); frame(w, {}); const hid = g.hide && g.wires.length === 1; let i = 0; for (; i < 600 && g.hide; i++) frame(w, {});
  ok(n[0] === 48 && n[1] === 48 && s.boss.wires.length === 2 && hid && !g.hide && !g.tail, `ステージ1 の砲台：当たり ${n.join('×')} px、本体のワイヤー ${s.boss.wires.length} 本、壊れて ${i} f で戻る`); }
{ // ステージ2：向かう点の横と縦は別々に見る。自機が右寄りで横が枠の外でも、縦は自機の高さへ来る（実：画面の縦 144〜178）
  const w = play('v:1', { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < 1300; i++) frame(w, {});
  Object.assign(s, { camL: 11500, camT: 0, pcam: null, cruise: null }); w.enemies.length = 0; for (let i = 0; i < 900; i++) { w.refVx = 0; put(w, s.X(s.camL + 65), s.Y(112)); frame(w, {}); }
  ok(s.boss.sy > 135 && s.boss.sy < 185, `ステージ2 の最後の敵：近づいて 900 f で画面の縦 ${s.boss.sy | 0}（原作 144〜178）`); }
{ // 場面 6：傷ついた母艦の煙は、着いたあとも出続ける（$82:D151 → D1F3）
  const w = play('v:6', { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < 700; i++) frame(w, {}); const n = w.loose.filter(o => o.pic === 'silofrost').length;
  ok(!s.ride && n >= 8, `場面 6 の母艦の煙：時計 ${s.clock} で ${n} 個（原作 12 個）`); }
process.exit(bad ? 1 : 0);
