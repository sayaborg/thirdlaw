// 試作：物理で動く人型（敵・味方。欄 w を持つ物）の体の傾きを、面ごと・種類ごとに数える（検証 486 章）。使い方：node entilt_proto.js [f 1200] [面…]
// 自機は右へ歩き、90 f ごとに跳ぶ。撃たない（倒れた物の影響を入れない）。傾き＝体の角の絶対値。0.35 rad（20 度）を超えた f と、いちばん大きい角、宙にいた f を出す
const path = require('path'), { play, frame, GM } = require(path.join(__dirname, '../../../tests/world.js'));
const N = +process.argv[2] || 1200, ids = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(GM.STAGES);
for (const id of ids) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, e.message.slice(0, 60)); continue; } w.god = true; const T = {};
  for (let f = 0; f < N && !w.over; f++) { frame(w, { mx: 1, jump: f % 90 < 20, jumpPressed: f % 90 === 0 });
    for (const e of w.enemies) { const m = e.w && e.w.m; if (!m || e.hp <= 0 || Math.abs(m.x - w.m.x) > 25) continue; let a = m.th != null ? m.th : m.a; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const k = e.kind || e.k || e.type, t = T[k] || (T[k] = { n: 0, big: 0, max: 0, air: 0, bigGround: 0, at: 0 }), air = m.feet.every(q => q.st === 'AIR'); t.n++; if (air) t.air++; if (a > .35) { t.big++; if (!air) t.bigGround++; } if (a > t.max) { t.max = a; t.at = f; } } }
  for (const k in T) { const t = T[k]; console.log(id, k, '見た f', t.n, '20 度超', t.big, '（足が着いて', t.bigGround + '）', '最大', (t.max * 57.3).toFixed(0) + ' 度（f ' + t.at + '）', '宙', t.air); } }
