// 試作：PUNCH が壁に当たった時・的（操縦者のいない物・いる機体）に当たった時の、自機の横の速さの変わり（検証 547）。重さの無い所に壁を 1 枚置く。node punchwall_proto.js
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), px = S.gameUnits('v').px;
function run(what, press) { const w = W.play('t:zerog', { enter: false, mech: 'player' }), m = w.m; w.enemies = [];
  for (let i = 0; i < 5; i++) W.frame(w, {});
  S.setSolids(what === '壁' ? [[m.x + 45 * px, m.x + 145 * px, m.y + 300 * px, m.y - 300 * px]] : []); m.vx = m.vy = 0;
  const a = m.wv; if (!a || a.kit !== 'v') return '武器の一式がヴァルケンでない ' + (a && a.kit); a.cur = a.use = 3; a.lv[3] = 2;
  if (what === '砲台') w.enemies = [{ type: 'pod', x: m.x + 50 * px, y: S.frame(m).sho[1], hp: 1e9, hp0: 1e9, ext: 1 }];
  let n = 0, far = 0; const v = [];
  for (let i = 0; i < 30; i++) { W.frame(w, { fire: press && i === 3, aimX: m.x + 90 * px, aimY: S.frame(m).sho[1] }); for (const q of w.shots) if (q.punch) { n++; far = Math.max(far, (q.x - m.x) / px); } v.push(m.vx); }
  return `拳のいた f ${n}（いちばん先 ${far.toFixed(0)} px）${w.enemies[0] ? '的の減り ' + ((1e9 - w.enemies[0].hp) > 0 ? 'あり' : 'なし') : ''} 横の速さ px/f：始め ${(v[2] / px / 60).toFixed(3)} 終わり ${(v[29] / px / 60).toFixed(3)}`; }
for (const k of ['何も無い', '壁', '砲台']) console.log(k, '｜殴る', run(k, true), '｜殴らない', run(k, false));
