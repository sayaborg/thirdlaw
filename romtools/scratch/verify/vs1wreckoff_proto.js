// 試作：ステージ1 の最後の敵を、画面の上へ出た所で倒すと、残骸がすぐ消えて穴が早く空くことを見る（検証 465 章）。使い方：node vs1wreckoff_proto.js
const { play, frame, put } = require('../../../tests/world.js'), B = require('../../../src/stage1boss.js'), I = { mx: 0, my: 0 };
for (const y of [560, 480, 440, 380]) { const w = play('v:0'), s = w.st, m = w.m; w.ghost = true; put(w, B.X(5270), B.Y(244)); frame(w, I); put(w, B.X(5450), B.Y(624) + m.P.hStand + 0.2); for (let k = 0; k < 60; k++) frame(w, I);
  s.boss.y = B.Y(y); frame(w, I); const T = s.camT; s.boss.ph = 2; s.boss.hp = -1; let t0 = null, hole = null; for (let f = 0; f < 600 && hole == null; f++) { frame(w, I); if (t0 == null && s.end && s.end.t > 0) t0 = f; if (s.end && s.end.ship) hole = f; }
  console.log('倒した時の本体の縦：地図', y, '画面', (y - T).toFixed(0), ' 残骸が無くなる f', t0, ' 穴が空く f', hole); }
