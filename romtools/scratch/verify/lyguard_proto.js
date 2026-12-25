// 検証 147：試作の 6c の番人の床の高さ・機体の位置・弾の出る高さを地図の座標で出す。node romtools/scratch/verify/lyguard_proto.js
const S = require('../../../src/sim.js'); const { play } = require('../../../tests/world.js');
const w = play('l:6c'), s = w.st, e = s.mech, PX = S.gameUnits('l').px;
const g = S.groundAt(s.X(2192), s.Y(1153 - 48));
console.log('床の縦（地図）', s.my ? s.my(g) : null, '機体 e.y（地図）', s.my ? s.my(e.y) : null, 'cy', e.cy, 'cy px', e.cy / PX, '弾の出る縦（地図）', s.my ? s.my(e.y + e.cy + 12 * PX) : null);
