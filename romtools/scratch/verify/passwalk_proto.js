// 試作：低い通路（passages_proto.js が拾う所）の中に自機を立たせ、歩く・撃ちながら歩く・跳ぶを試し、速さと傾きを平らな広い所と比べる（検証 611 章）。使い方：node passwalk_proto.js 面 横0 横1 床y [左から入る px 0]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, X0, X1, Y0, IN] = process.argv;
const go = (dir, inp, name) => { const w = play(id, { enter: false }), s = w.st, m = w.m, px = s.X(1) - s.X(0), x0 = dir > 0 ? +X0 - (+IN || -24) : +X1 + (+IN || -24), up = m.y - A.groundAt(m.x, m.y), g = A.groundAt(s.X(x0), s.Y(+Y0 - 4) );
  put(w, s.X(x0), g + up); m.vx = m.vy = 0; const st = i => { w.enemies.length = 0; w.shots && 0; m.hp = m.hpMax; frame(w, i); }; for (let f = 0; f < 60; f++) st({}); const a = s.mx(m.x), T = []; let th = 0, n = 0, lo = 1e9;
  for (; n < 300; n++) { const x = s.mx(m.x); if (dir > 0 ? x > +X1 - 12 : x < +X0 + 12) break; st({ mx: dir, aimX: m.x + dir * 30, aimY: m.y, ...inp(n) }); th = Math.max(th, Math.abs(m.th)); lo = Math.min(lo, m.y - A.groundAt(m.x, m.y)); if (n % 40 === 39) T.push(s.mx(m.x).toFixed(0)); }
  return `${name} ${(dir * (s.mx(m.x) - a) / Math.max(1, n)).toFixed(2)} px/f（${n} f、傾き最大 ${th.toFixed(2)}、着 横${s.mx(m.x).toFixed(0)} 縦${s.my(m.y).toFixed(0)}）`; };
const W = () => ({}), F = n => ({ fire: true, firePressed: n === 0 }), J = n => ({ jump: n % 60 < 20, jumpPressed: n % 60 === 0 }), D = () => ({ dash: true, dashHeld: true });
console.log(id, `横${X0}〜${X1} 床${Y0}｜右へ`, go(1, W, '歩く'), go(1, F, '撃つ'), go(1, J, '跳ぶ'), '｜左へ', go(-1, W, '歩く'), go(-1, F, '撃つ'));
