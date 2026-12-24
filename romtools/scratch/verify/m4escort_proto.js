// 検証 551.4：試作のレイノス2 任務 4 で、補給部隊が出る f の画面の中心と車の位置（原作は中心 2891 px で 3211〜3764）。自機を合流の手前へ運び、右へ歩かせる
const W = require('../../../tests/world.js'), w = W.play('l2:4'), s = w.st; for (let f = 0; f < 300; f++) W.frame(w, {});
W.put(w, s.X(2700), w.m.y - 2); let c0;
for (let f = 0; f < 2400 && !s.cars; f++) { w.m.hp = 1e9; c0 = s.camL + s.vw / 2; W.frame(w, { mx: 1 }); }
console.log(s.cars ? '出た' : '出ない', '前の f の中心', c0.toFixed(1), 'その f', (s.camL + s.vw / 2).toFixed(1), '自機', s.mx(w.m.x).toFixed(1), '車', s.cars ? (s.cars.list || s.cars.length ? [].concat(s.cars.list || s.cars).map(e => Math.round(s.mx((e.e || e).x))) : Object.keys(s.cars)) : '', w.enemies.filter(e => e.ally).map(e => Math.round(s.mx(e.x))).join());
