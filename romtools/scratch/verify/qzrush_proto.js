// 試作：任務 7 の QZ が、任務の始めから何 f で初めて突進するかを、乱数の種ごとに数える。right を付けると、右を押し続けた時の傷と QZ との横の差を 600 f ごとに書く（検証 631.2）
// 使い方：node romtools/scratch/verify/qzrush_proto.js 種の始め 種の終わり [right]
const { play, frame } = require('../../../tests/world.js'), PX = 0.16, [a, b] = process.argv.slice(2, 4).map(Number), right = process.argv[4] === 'right', first = [];
for (let z = a; z < b; z++) {
  const w = play('l2:7', { enter: false }), s = w.st, m = w.m, hurt = [], gap = []; s.seed = z * 7919; let sum = 0, f = 0;
  for (; f < 6000; f++) {
    m.hp = m.hpMax; m.ruin = 0; frame(w, right ? { mx: 1 } : {}); sum += (m.hpMax - m.hp) / w.dmgJ; const c = s.qzp && s.qzp[0];
    if (!right && c && c.ph === 'charge') break;
    if (f % 600 === 599) { hurt.push(Math.round(sum)); sum = 0; gap.push(Math.round((c.x - m.x) / PX)); }
  }
  if (right) console.log('種', z, '600 f ごとの傷', hurt.join(' '), '｜QZ との横の差 px', gap.join(' ')); else first.push(f);
}
if (!right) console.log('初めての突進（f。6000 は、しなかった）', first.sort((p, q) => p - q).join(' '));
