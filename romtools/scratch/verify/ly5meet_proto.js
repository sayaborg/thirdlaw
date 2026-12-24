// 試作：レイノス 5 面目で、立っている味方に触れたとみなす時の横の差（検証 597 章）。使い方：node ly5meet_proto.js
const { play, frame } = require('../../../tests/world.js'), w = play('l:5', { enter: false }), s = w.st, a = s.wait;
for (let f = 0; f < 6000 && !s.met; f++) { w.m.hp = 1e5; frame(w, { mx: 1, jump: f % 80 < 30, jumpPressed: f % 80 === 0 }); if (s.met) console.log(f, '自機 − 味方 横', (s.mx(w.m.x) - s.mx(a.x)).toFixed(1)); }
console.log("終わり 横", (s.mx(w.m.x) - s.mx(a.x)).toFixed(1), "合流", s.met || 0);
