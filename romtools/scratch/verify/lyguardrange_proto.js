// 検証 537：試作の 6c の番人が歩く範囲（地図の px）。自機を部屋の左か右の端に置き続ける。原作の操縦は 1994 未満で左、2416 以上で右の入力を消す
const T = require('../../../tests/world.js');
for (const side of ['L', 'R']) { const w = T.play('l:6c', { enter: false }), s = w.st, e = s.mech, m = w.m; let lo = 1e9, hi = -1e9, t = [];
  const X = side === 'L' ? 1950 : 2480; T.put(w, s.X(2110), A0(w, s, 2110));
  for (let f = 0; f < 1800; f++) { T.frame(w, {}); m.hp = 1e9; if (e.awake) { T.put(w, s.X(X), A0(w, s, X)); e.blow = null; const x = s.mx(e.x); lo = Math.min(lo, x); hi = Math.max(hi, x); if (f % 200 === 0) t.push([f, Math.round(x), Math.round(s.mx(m.x)), Math.round(s.camL)]); } }
  console.log(side, '起きた', !!e.awake, '番人の横', Math.round(lo), '〜', Math.round(hi), '画面', Math.round(s.camL), JSON.stringify(s.lim && s.lim.map(Math.round)), JSON.stringify(t)); }
function A0(w, s, x) { return require('../../../src/sim.js').groundAt(s.X(x), s.Y(1100)); }
