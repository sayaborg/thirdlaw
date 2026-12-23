// 検証 539：試作のレイノス 5 面目の強い機体が、自機から横にどれだけ離れるか（実機は lyacewalk.py）。使い方：node lyacewalk_proto.js [押す向き 0,-1,1] [始める横 地図 px]
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
for (const mx of (process.argv[2] || '0').split(',').map(Number)) { const w = W.play('l:5', { enter: false }), s = w.st; if (process.argv[3]) W.put(w, s.X(+process.argv[3]), S.groundAt(s.X(+process.argv[3]), s.Y(300)) + 6);
  s.met = 1; s.wait && (s.wait.hp = 0); s.f = 7100; let a = null, n = 0, o = [], far = 0, end = '';
  for (let f = 0; f < 5200; f++) { w.m.hp = w.m.hpMax; W.frame(w, { mx: a ? mx : 0, my: 0 }); if (w.over || s.clear) { end = '終わり f' + (n) + (s.clear ? ' 成功' : ' ' + (w.over && w.over.why)); break; }
    if (!a) { a = w.enemies.find(e => e.name === '強い機体' || e.art === 'lyu_ace'); if (!a) continue; } n++; if (!a.leave) far = Math.max(far, Math.abs(s.mx(a.x) - s.mx(w.m.x))); if (n % 200 === 1) o.push((s.mx(a.x) | 0) + ',' + (s.my(a.y) | 0) + '(' + (s.mx(w.m.x) | 0) + (a.leave ? ' 去' : '') + ')'); }
  console.log('押す', mx, a ? '' : '出ない', '離れた最大', far | 0, end, o.join(' ')); }
