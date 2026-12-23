// 試作：レイノス 4a の先に降りる味方の位置（地図の横・画面の縦 px）を 15 f ごとに出す（検証 497 章）。使い方：node ly4acrew_proto.js
const { play, frame } = require('../../../tests/world.js'), w = play('l:4a', {});
for (let f = 0; f < 460; f++) { frame(w, {}); if (f % 15) continue; const s = w.st; console.log(f, '自機', s.mx(w.m.x).toFixed(0), (s.my(w.m.y) - s.camT).toFixed(0), '落ちた深さ', (s.sink || 0).toFixed(1), '味方', w.enemies.filter(e => e.ally).map(e => s.mx(e.x).toFixed(0) + ',' + (s.my(e.y) - s.camT).toFixed(0)).join(' ')); }
