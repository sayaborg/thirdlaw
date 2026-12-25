// node lyhop6a_proto.js [種の数] [出力間隔] [表示するフレーム数] [面]
// 引数なしで、原作の lyhoptrack.py と同じく浮遊・跳躍の切り替わりを出す。
const { play, frame, sow } = require('../../../tests/world.js');
const A = require('../../../src/sim.js');
const VPF = A.gameUnits('l').px * 60;
const [, , count = 1, interval = 0, limit = 4000, stage = 'l:6a'] = process.argv;

for (let z = 1; z <= +count; z++) {
  const w = play(stage, { enter: false }), s = w.st;
  sow(w, z * 7919);
  if (s.luck) s.luck.seed = z * 7919;
  let enemy, born, previous;
  console.log(stage, '種', z * 7919);
  for (let f = 0; f < 4000; f++) {
    w.m.hp = w.m.hpMax;
    frame(w, {});
    if (!enemy) {
      enemy = w.enemies.find(e => e.type === 'lyhop');
      if (!enemy) continue;
      born = f;
    }
    const age = f - born;
    if (!w.enemies.includes(enemy)) {
      console.log(age, '退場');
      break;
    }
    enemy.hp = Math.max(enemy.hp, enemy.hp0);
    const state = enemy.ph ? '跳躍 残り' + enemy.n : '浮遊';
    if (age < +limit && (+interval ? age % +interval === 0 : state !== previous)) {
      const x = Math.round(s.mx(enemy.x) - s.camL);
      const y = Math.round(s.my(enemy.y + (enemy.cy || 0)) - s.camT);
      const vx = enemy.w ? enemy.w.m.vx / VPF : enemy.vx;
      console.log(age, state, '横', x, '縦', y, '横速度', vx.toFixed(2));
    }
    previous = state;
  }
  if (!enemy) console.log('出現なし');
}
