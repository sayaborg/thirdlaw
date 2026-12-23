// 試作：弾倉のある武器を 700 f 撃ち続け、続けて何発出て、次まで何 f あくかを数える（検証 419 章）。撃った f は弾倉の数えが変わった f（試作は、変わる時に必ず弾を 1 発出す）
//  使い方：node romtools/scratch/verify/magbullets_proto.js
const { play, GM } = require('../../../tests/world.js');
function run(name, stage, prep, mag) { const w = play(stage), a = w.m.wv, shot = []; prep(a); let p = mag(a);
  for (let f = 0; f < 700; f++) { w.m.hp = w.m.hpMax; for (let j = 0; j < Math.round(1 / 60 / GM.DT); j++) { GM.tick(w, { fire: true, ax: w.m.x + 10, ay: w.m.y }); const v = mag(a); if (v !== p) shot.push(f); p = v; } }
  const gaps = []; let n = 1; for (let i = 1; i < shot.length; i++) { const d = shot[i] - shot[i - 1]; if (d > 20) { gaps.push([n, d]); n = 0; } n++; }
  console.log('試作', name, '撃った数', shot.length, '［続けて出た数, そのあとの間］', JSON.stringify(gaps)); }
for (const L of [1, 2, 3]) run('VULCAN L' + L, 'v:11', a => { a.lv[0] = L; }, a => a.mag);
