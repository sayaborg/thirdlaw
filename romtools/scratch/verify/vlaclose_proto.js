// 検証 544：試作の LASER の当たる縦の幅と、離したあとの傷。使い方：node vlaclose_proto.js
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
function go(lv, dy, on, off) { const w = W.play('v:10', { enter: false }), m = w.m; for (let i = 0; i < 40; i++) W.frame(w, {}); const a = m.wv; a.cur = a.use = 1; a.lv[1] = lv; a.la = 40;
  const px = S.gameUnits('v').px, fr = S.frame(m), y = fr.muz[1] + dy * px, e = { type: 'pod', x: m.x + 70 * px, y, hp: 1e9, hp0: 1e9, ext: 1, hb: null, box: [16 * px, 8 * px] }; w.enemies = [e]; const d = []; let hp = e.hp;
  for (let f = 0; f < on + off; f++) { m.hp = m.hpMax; w.enemies = [e]; e.x = m.x + 70 * px; e.y = y; W.GM.tick(w, { fire: f < on, aimX: m.x + 500, aimY: S.frame(m).muz[1] }); for (let k = 1; k < 4; k++) W.GM.tick(w, { fire: f < on, aimX: m.x + 500, aimY: S.frame(m).muz[1] }); if (e.hp < hp) d.push(f); hp = e.hp; } return { d, box: S.enBox && S.enBox(e) }; }
for (const lv of [1, 2, 3]) { const h = []; for (let dy = -30; dy <= 30; dy += 2) if (go(lv, dy, 40, 0).d.length) h.push(dy); const r = go(lv, 0, 40, 24); console.log('レベル', lv, '当たる縦のずれ', h[0], h[h.length - 1], '傷の f', r.d.join(' '), '箱', JSON.stringify(r.box)); }
