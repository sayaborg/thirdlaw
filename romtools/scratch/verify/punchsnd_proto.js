// 試作：ヴァルケンの PUNCH を空振り・壁・敵に当てた時に、頼む音の番号と f を出す（検証 549。原作は当たった時だけ 36）。node punchsnd_proto.js
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), px = S.gameUnits('v').px;
function run(what) { const w = W.play('t:zerog', { enter: false, mech: 'player' }), m = w.m; w.enemies = [];
  for (let i = 0; i < 5; i++) W.frame(w, {});
  S.setSolids(what === '壁' ? [[m.x + 45 * px, m.x + 145 * px, m.y + 300 * px, m.y - 300 * px]] : []);
  const a = m.wv; a.cur = a.use = 3; a.lv[3] = 2;
  if (what === '敵') w.enemies = [{ type: 'pod', x: m.x + 50 * px, y: S.frame(m).sho[1], hp: 1e9, hp0: 1e9, ext: 1 }];
  const o = [];
  for (let i = 0; i < 30; i++) { W.frame(w, { fire: i === 3, aimX: m.x + 90 * px, aimY: S.frame(m).sho[1] }); for (const L of [m.ev, w.ev]) for (const q of L || []) { const t = typeof q === 'string' ? q : JSON.stringify(q); if (/13|36|se/.test(t)) o.push(`f${i - 3} ${t}`.slice(0, 60)); } if (w.enemies[0] && w.enemies[0].hp < 1e9 && !o.hit) { o.hit = 1; o.push(`f${i - 3} 当たり`); } }
  return o.join(' / ') || '（出来事なし）'; }
for (const k of ['空振り', '壁', '敵']) console.log(k, run(k));
