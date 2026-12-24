// 試作 場面 5：動いてくる母艦の甲板に、着く前から乗せて、甲板に対する動きを見る（検証 619 章。実機は deckride.py）。使い方：node deckride_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
for (const [nm, key] of [['放す', f => ({})], ['右', f => ({ mx: f >= 60 && f < 100 ? 1 : 0 })], ['左', f => ({ mx: f >= 60 && f < 100 ? -1 : 0 })], ['上', f => ({ my: f >= 60 && f < 80 ? 1 : 0 })], ['撃つ', f => ({ fire: f >= 60, firePressed: f === 60 })]]) {
  const w = play('v:5', { enter: false }), s = w.st, m = w.m, step = i => { for (const e of w.enemies) if (e !== s.deck && !e.mode) e.cd = 999; m.hp = m.hpMax; w.shots = w.shots.filter(b => b.own || b.me); frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); };
  let n = 0; while (s.clock < 2540 && n++ < 6000) step({}); const o = []; if (!s.deck) { console.log('甲板なし', s.clock); break; }
  for (let f = 0; f < 170; f++) { if (f < 2) { put(w, (s.deck.box[0] + 162 * (s.X(1) - s.X(0))), s.deck.box[2] + 4.4); m.vx = m.vy = 0; } step(key(f)); if (f % 12 === 0) o.push(`${f}:${(s.mx(m.x) - s.camL - s.deck.px).toFixed(0)},${(s.my(m.y) - s.camT - s.deck.py).toFixed(0)}${A.planted(m) ? '' : '宙'}`); }
  console.log(nm, '（f:甲板から見た横, 縦）', o.join(' '), '自機の画面の横', (s.mx(m.x) - s.camL).toFixed(0), '甲板', s.deck.px.toFixed(0), s.deck.py.toFixed(0), '傾き', (m.th * 57.3).toFixed(0), '次', s.next || ''); }
