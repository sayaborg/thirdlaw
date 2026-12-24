// 検証 587：試作の面に出た、壊せる物（自機の弾が当たる・耐久がある）ごとに、点・耐久・装甲・触れる傷・倒れた時の爆発・撃たれた光・鳴る音を並べる。
// ふつうに進むほかに、出た物を順に倒す（ボスの段と、親が倒れた後の子も見る）。 node objfields_proto.js v|l|l2 [f 数]
const S = require('../../../src/sim.js'), GM = require('../../../src/game.js'), { play, frame } = require('../../../tests/world.js');
const g = process.argv[2], N = +(process.argv[3] || 2400), rows = new Map(), num = v => v == null ? '-' : typeof v === 'number' ? Math.round(v * 100) / 100 : typeof v === 'object' ? 'obj' : String(v);
for (const id of Object.keys(GM.STAGES).filter(i => i.startsWith(g + ':'))) for (const kill of [90, 400]) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log('作れない', id, e.message); continue; }
  try { for (let f = 0; f < N && !w.over; f++) { w.m.hp = w.m.hpMax || w.m.hp; frame(w, { right: f % 300 < 230, jump: f % 90 < 25, fire: f % 60 < 20 });
    for (const e of w.enemies) { if (e.ally) continue; const k = [e.type, e.art || e.vart || '', e.h || e.kind || '', e.role || ''].join('/'); const q = [num(e.pts), num(e.hp0), num(e.ar), num(e.touch), e.fell === null ? 'null' : num(e.fell), e.hard ? 'hard' : '', S.isThru(e) ? 'thru' : '', num(e.drop)].join(' '); const r = rows.get(k) || { ids: new Set(), q: new Set() }; r.ids.add(id.split(':')[1]); r.q.add(q); rows.set(k, r); }
    if (f % kill === kill - 1) { const e = w.enemies.find(e => !e.ally && e.hp > 0 && !e.hard && !S.isThru(e)); if (e) { e.hp = 0; S.felled(w, e); } } } } catch (e) { console.log('止まった', id, String(e.message).slice(0, 100)); } }
console.log('型/絵/種類/役 | 点 耐久 装甲 触れる 倒れた時 印 品 | 面'); for (const [k, r] of [...rows].sort()) console.log(k, '|', [...r.q].slice(0, 5).join(' ; '), '|', [...r.ids].join(','));
