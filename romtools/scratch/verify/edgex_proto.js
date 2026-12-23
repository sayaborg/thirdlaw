// 試作：左・右を押し続けて、自機が止まる画面の横（px）を出す（検証 526 章。実機は vedgex.py）。使い方： node edgex_proto.js v:1,v:7 [f 700]
const { play, frame } = require('../../../tests/world.js'), N = +process.argv[3] || 700;
for (const id of process.argv[2].split(',')) for (const mx of [-1, 1]) {
  const w = play(id, { enter: false }), s = w.st; let lo = 1e9, hi = -1e9, q = 0;
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; frame(w, { mx }); if (w.st !== s) break; q = s.mx(w.m.x) - s.camL; lo = Math.min(lo, q); hi = Math.max(hi, q); }
  console.log(id, mx < 0 ? '左' : '右', '画面の横 最小', lo.toFixed(0), '最大', hi.toFixed(0), '終わり', q.toFixed(0), 'カメラ', s.camL | 0, JSON.stringify(s.lim));
}
