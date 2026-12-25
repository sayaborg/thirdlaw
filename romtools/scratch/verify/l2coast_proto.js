// node romtools/scratch/verify/l2coast_proto.js
// l2coast.py の無風・過熱直後と同じ横速度・熱から、60 f の移動を測る。
const S = require('../../../src/sim.js');
const { play } = require('../../../tests/world.js');
const { px, vpf } = S.gameUnits('l2');

function measure(input) {
  const w = play('l2:7', { enter: false }), m = w.m;
  S.setSolids([]);
  S.setEnemies([]);
  w.sides = w.sideS = w.air = null;
  w.enemies.length = 0;
  const tick = pad => {
    for (let i = 0; i < 4; i++) S.step(w, pad, 1 / 240);
  };
  for (let f = 0; f < 60; f++) tick({});
  m.hot = true;
  m.fuel = 1 - 12536 / 12544;
  m.vx = 2040 / 256 * vpf;
  m.vy = 0;
  for (const foot of m.feet) {
    foot.pvx = m.vx;
    foot.pvy = m.vy;
  }
  const x = m.x, y = m.y, vx = m.vx;
  for (let f = 0; f < 60; f++) {
    tick(input);
    if (!m.hot || m.thr.length) throw Error('過熱中に噴射が再開しました');
  }
  console.log(JSON.stringify(input), '横速度', vx / vpf, '→', (m.vx / vpf).toFixed(4),
    '60 f の移動 px', ((m.x - x) / px).toFixed(3), ((m.y - y) / px).toFixed(3),
    '熱', Math.round((1 - m.fuel) * 12544));
}

for (const input of [{}, { my: 1 }, { mx: -1 }, { mx: 1 }, { mx: 1, jump: true }, { jump: true }]) measure(input);
