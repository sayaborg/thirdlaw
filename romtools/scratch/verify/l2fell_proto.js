// 試作：レイノス2 の敵が倒れた時に、どの作品の爆発の行を出すかを種類ごとに数える（検証 574 章）。使い方：node romtools/scratch/verify/l2fell_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
for (const id of ['l2:1', 'l2:2', 'l2:3', 'l2:4', 'l2:5', 'l2:6']) {
  const w = play(id, { enter: false }), s = w.st, seen = {};
  for (let f = 0; f < 6000; f++) {
    w.m.hp = w.m.hpMax; s.lost = null;
    if (f % 6 === 0 && s.W) put(w, s.X((f * 8) % s.W), s.Y(200 + ((f / 6) % 7) * 60));
    frame(w, {});
    for (const e of w.enemies.concat(s.act || [])) {
      const k = e.type + ':' + (e.h || e.pset || '') + (e.duel != null ? '(' + (e.duel + 1) + ' 人目)' : ''); if (seen[k] || !(e.hp > 0) || e.ally) continue;
      const kf = (A.KINDS[e.type] || A.KINDS._).fell, r = e.fell !== undefined ? ['物', e.fell] : kf !== undefined ? ['種類', kf] : ['作品', ''];
      seen[k] = r[0] + '=' + JSON.stringify(r[1]);
    }
  }
  console.log(id, Object.entries(seen).map(q => q.join(' ')).join(' | '));
}
