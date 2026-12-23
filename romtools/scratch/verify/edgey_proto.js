// 試作：ヴァルケンの飛ぶ場面で上か下を押し続けた時の、自機の画面の縦の限り（検証 525 章）
const { play, frame } = require('../../../tests/world.js');
for (const id of ['v:1', 'v:2', 'v:4', 'v:5', 'v:8', 'v:17']) { const o = [];
  for (const dir of [1, -1]) for (const mx of [0, -1, 1]) { const w = play(id, { enter: false }); let lo = 1e9, hi = -1e9, y = 0, f = 0, end = '';
    for (; f < 600; f++) { w.m.hp = Math.max(w.m.hp, w.m.hpMax * .9); frame(w, { mx, my: dir, up: dir > 0, down: dir < 0, jump: dir > 0, crouch: dir < 0 }); if (!w.st.my) break; y = w.st.my(w.m.y) - w.st.camT; if (f > 60) { lo = Math.min(lo, y); hi = Math.max(hi, y); } if (w.m.hp <= 0 || w.over) { end = ' f' + f + ' ' + (w.st.lost || 'やられた'); break; } }
    o.push((dir > 0 ? '上' : '下') + (mx || '') + ' ' + lo.toFixed(0) + '〜' + hi.toFixed(0) + ' 終わり ' + y.toFixed(0) + ' カメラ縦 ' + (w.st.camT || 0).toFixed(0) + end); }
  console.log(id + '\n   ' + o.join('\n   ')); }
