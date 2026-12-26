// レイノス2 任務 3。l2dmgdist.py と命中時の損傷を比べる。開発版は平地・水平照準のため命中回数は比較しない。
// node romtools/scratch/verify/dmgdist_proto.js MG-100,MG-120 [-40,-70,-100,-130,-160] [--trace]
const S = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const aim = 40, fire = 50;
const px = S.gameUnits('l2').px, distances = (process.argv.slice(3).find(arg => arg !== '--trace') || '-40,-70,-100,-130,-160').split(',').map(Number);
function hold(w, x, y) {
  put(w, x, y);
  w.m.vx = w.m.vy = w.m.th = w.m.om = 0;
}
for (const gun of process.argv[2].split(',')) for (const d of distances) {
  const gear = S.l2Start();
  gear[0] = gun;
  const w = play('l2:3', { enter: false, gear: { l2: gear } }), m = w.m;
  let enemy;
  for (let f = 0; f < 3000 && !enemy; f++) {
    m.hp = m.hpMax;
    frame(w, {});
    enemy = w.enemies.find(q => q.w && q.pset === 'l2duel1' && q.hp > 0);
  }
  if (!enemy) throw Error('任務 3 の最初の相手が出現しない');
  for (let f = 0; f < 60; f++) { m.hp = m.hpMax; frame(w, {}); }
  const {x, y} = m, floor = S.groundAt(x, y), hp = enemy.hp, hits = [], counts = {};
  S.setSolids([[-1e4, 1e4, floor, floor - 50]]);
  let total = 0;
  for (let f = 0; f < aim + fire; f++) {
    m.hp = m.hpMax;
    hold(w, x, y);
    hold(enemy.w, x + d * px, y);
    enemy.x = enemy.w.m.x;
    enemy.y = y;
    enemy.hp = hp;
    frame(w, { fire: f >= aim, firePressed: f === aim, aimX: x + 30 * Math.sign(d), aimY: y });
    if (f < aim) continue;
    const loss = Math.round((hp - enemy.hp) * 10) / 10;
    if (process.argv.includes('--trace')) {
      const pos = v => Math.round(v / px * 16) / 16;
      const shots = w.shots.filter(s => s.own).map(s => [s.age, pos(s.x - x), pos(y - s.y)]);
      console.log('発射入力から', f + 1 - aim, '損傷', loss, '弾（経過・横・下、重心基準）', shots);
    }
    if (loss > 0) {
      counts[loss] = (counts[loss] || 0) + 1;
      total += loss;
      hits.push(f + 1 - aim);
    }
  }
  console.log(gun, '距離', d, '傷', JSON.stringify(counts), '合計', Math.round(total), '当たった f', hits.join(' '));
}
