// 触れる判定（設計の見直し 70。検証 342.2・342.3）：物の箱か点が、自機の体の形（胴体と脚）に触れた時だけ当たる。node tests/touch.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const PX = S.LY_PX, stand = () => { const w = play('t:flat'), m = w.m; w.enemies.length = 0; S.setGame(w, 'l'); S.fullHp(w, 1000); for (let f = 0; f < 60; f++) frame(w, { mx: 0, aimX: m.x + 50, aimY: m.y }); return w; };
{ // 点は体の形で：胴の中・足先は当たり、頭の上と、股の下（脚の間）は当たらない
  const w = stand(), m = w.m, foot = Math.min(...m.feet.map(f => f.y)), f0 = m.feet[0], b = S.bodyBox(m, m.P), q = (x, y) => S.touchPt(w, x, y) ? 1 : 0, r = [q(m.x, m.y), q(f0.x, foot + 0.2), q(m.x, b[3] + 0.3), q(b[2] + 0.3, m.y)];
  say(r.join('') === '1100', '点：胴の中・足・頭の 0.3 m 上・胴の 0.3 m 前 ＝ ' + r.join('・')); }
{ // 箱が 2 つの物：間のすき間では当たらない。向きを返す物は、向きと一緒に箱も返る
  const w = stand(), m = w.m, e = { type: 'fly', ext: 1, x: m.x, y: m.y, face: 1, mirB: 1, hb: S.pxBoxes([[40, 10, -5, 10], [-90, 10, -5, 10]], PX) };
  const gap = !!S.touchEn(w, e); e.x = m.x - 45 * PX; const right = !!S.touchEn(w, e); e.face = -1; const left = !!S.touchEn(w, e);
  say(!gap && right && !left, '箱 2 つの物：すき間 ' + gap + '、右の箱 ' + right + '、向きを返すと ' + left); }
{ // 触れる箱 tb を持つ物は、撃たれる箱 hb でなく tb で触れる。触れた世界の箱が返る
  const w = stand(), m = w.m, e = { type: 'fly', ext: 1, x: m.x, y: m.y, hb: S.pxBoxes([20, 20], PX), tb: S.pxBoxes([60, 20, -10, 20], PX) }, a = S.touchEn(w, e); e.x = m.x - 70 * PX; const b = S.touchEn(w, e);
  say(!a && b && Math.abs(b[0] - (e.x + 60 * PX)) < 1e-9, '触れる箱 tb：hb に重なる時 ' + !!a + '、tb に重なる時 ' + !!b); }
if (require('../src/data.js').VSCENES) { // ヴァルケン場面 11 の飛ぶボスの突進（検証 571.2）：鼻先（進む先 48〜80 px）で当たり、ボスの向きへ押される。体のまん中では当たらない
  const V = S.PXM, res = [64, 0].map(d => [1, -1].map(f => { const w = play('v:11'), s = w.st, m = w.m, b = s.boss; for (let i = 0; i < 30; i++) frame(w, {}); Object.assign(b, { ph: 2, pt: 100, face: f, vxp: 2 * f, vyp: 0, tx: s.mx(m.x) + 400 * f, ty: s.my(m.y), x: m.x - f * (d + 200) * V, y: m.y }); m.vx = 0; s.f = 1; require('../src/vscene.js').step(w, 1 / 60);
    Object.assign(b, { x: m.x - f * d * V, y: m.y }); const h0 = m.hp; m.vx = 0; w.hurtF = null; require('../src/vscene.js').step(w, 1 / 60); return [Math.round(S.hpN({ m: { hp: h0 - m.hp }, dmgJ: w.dmgJ })), Math.sign(Math.round(m.vx * f))].join(':'); }).join('・'));
  say(res[0] === '24:1・24:1' && res[1] === '0:0・0:0', '場面 11 の突進（傷:押す向き。右向き・左向き）：鼻先 ' + res[0] + '、体のまん中 ' + res[1]); }
if (require('../src/data.js').VSCENES) { // ヴァルケン場面 16 の小さい物（種類 72・76・7A）：触れると砕ける。箱のすぐ外では砕けない
  const V = S.PXM, res = [[0x72, 8], [0x76, 16], [0x7A, 12]].map(([k, hx]) => [1.2, -0.3].map(gap => { const w = play('v:16'), s = w.st, m = w.m; for (let i = 0; i < 30; i++) frame(w, {}); s.todo.forEach(o => { o.done = 1; }); s.act.length = 0; w.enemies.length = 0; const b = S.bodyBox(m, m.P);
    const e = { type: 'l2fly', ext: 1, k, x: b[0] - gap - hx * V, y: m.y, hp: 1, hp0: 1, t: 1, len: 8, top: 0, ly: 1, hb: S.pxBoxes(k === 0x76 ? [-12, 28, -20, 29] : [hx, 8], V) }; s.act.push(e); w.enemies.push(e); m.vx = m.vy = 0; const h0 = m.hp; require('../src/vscene.js').step(w, 1 / 60); return [e.hp > 0 ? '残る' : '砕ける', Math.round(h0 - m.hp)].join(''); }).join('・'));
  say(res.every(r => /^残る0・砕ける/.test(r)), '場面 16 の 72・76・7A：1.2 m あけると／0.3 m 重ねると ' + res.join('／')); }
console.log(bad ? 'NG' : 'ok');
