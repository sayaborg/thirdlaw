// 試作：場面 14 の相手の突進が当たった前後の速さと、相手・自機が転んでいる f（検証 466 章）。使い方：node v14hit_proto.js 歩き（−1・0・1）
const { play, frame } = require('../../../tests/world.js'), mx = +(process.argv[2] || 0), w = play('v:14', { enter: false }), s = w.st, m = w.m, V = v => (v / 8.4).toFixed(2); let D = 0, n = 0, fe = 0, fm = 0, last = null, k = 0;
frame(w, { mx }); for (let f = 1; f < 3000; f++) { const a = s.ace.w.m, q = `相手 横 ${(s.mx(a.x) - s.camL).toFixed(0)} 速さ ${V(a.vx)} 傾き ${a.th.toFixed(2)} 自機 横 ${(s.mx(m.x) - s.camL).toFixed(0)} 速さ ${V(m.vx)} 傾き ${m.th.toFixed(2)}`, d = s.ace.dashT || 0;
  if (D > 0 && d === 0) { n++; if (n < 4) { console.log('突進の終わり f', f, D > 1 ? '当たり' : '時間切れ'); console.log('  前', last); k = 3; } } else if (k-- > 0) console.log('  後', q);
  D = d; last = q; if (Math.cos(a.th) < 0.36) fe++; if (Math.cos(m.th) < 0.36) fm++; frame(w, { mx }); m.hp = m.hpMax; }
console.log('歩き', mx, '突進', n, '回。横倒し（傾き 1.2 rad 超）の f：相手', fe, '自機', fm, '/ 3000');
