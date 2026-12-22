// 試作：自機が地形にはさまって、どの入力でも動けなくなることがあるか（検証 384 章）。
// 面の地形から、立った自機が入る所（床があり、上に空きがある）を拾い、天井までの高さが 44〜72 px の「低い所」に置く。乱数の入力（歩く・跳ぶ・ローラー・しゃがむ・ねらいと撃つ）を 600 f 与え、
//  そのあと 13 通りの入力を 90 f ずつ試す。どれでも胴の中心が 4 px 以上動かなければ「はさまった」と数え、そのときの点ごとの押す向きを出す。敵は消し、耐久は満タン、時間切れは見ない。
// 使い方：node romtools/scratch/verify/wedge_proto.js 面 [回数 40] [種 1] [詳しく＝v]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const id = process.argv[2], N = +process.argv[3] || 40, V = process.argv[5] === 'v'; let seed = +process.argv[4] || 1; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const w0 = play(id), s0 = w0.st; if (!s0 || !s0.X || !A.getG()) { console.log(id, '重力の無い面か、地図の無い面'); process.exit(0); }
const sol = (s, x, y) => !!A.solidAt(s.X(x), s.Y(y)), spots = [];
for (let x = 40; x < (s0.W || 0) - 40; x += 16) for (let y = 40; y < (s0.H || 0) - 8; y += 8) { if (sol(s0, x, y) || !sol(s0, x, y + 8)) continue; let h = 0; while (h < 80 && !sol(s0, x, y - h)) h += 4; if (h >= 44 && h <= 72 && [-12, 12].every(d => !sol(s0, x + d, y - 4) && !sol(s0, x + d, y - 40))) spots.push([x, y + 8 - (y % 8 ? 0 : 0), h]); }
let stuck = 0, deep = 0; const by = {};
const TRY = [{}, { mx: 1 }, { mx: -1 }, { crouch: true }, { crouch: true, mx: 1 }, { crouch: true, mx: -1 }, { mx: 1, dash: true }, { mx: -1, dash: true }, { J: 1 }, { J: 1, mx: 1 }, { J: 1, mx: -1 }, { aim: -20 }, { aim: 20 }];
for (let n = 0; n < N && spots.length; n++) { const w = play(id), s = w.st, m = w.m, [x, y, h] = spots[rnd() * spots.length | 0]; put(w, s.X(x), s.Y(y) + m.P.hStand - m.P.hip[1]); let i = {};
  const go = q => { w.enemies.length = 0; w.shots.length = 0; m.hp = m.hpMax; if (s.lost) s.lost = ''; frame(w, q); };
  for (let f = 0; f < 600; f++) { if (f % 20 === 0) i = { mx: [-1, 0, 1][rnd() * 3 | 0], jump: rnd() < 0.5, crouch: rnd() < 0.2, dash: rnd() < 0.25, fire: rnd() < 0.3, aimX: m.x + (rnd() - 0.5) * 40, aimY: m.y + (rnd() - 0.5) * 40 }; go(Object.assign({}, i, { jumpPressed: i.jump && f % 20 === 0 })); }
  const x0 = m.x, y0 = m.y; let far = 0; for (const T of TRY) for (let f = 0; f < 90 && far < 4; f++) { const q = Object.assign({}, T); if (T.J) { q.jump = f % 45 < 30; q.jumpPressed = f % 45 === 0; } if (T.aim) Object.assign(q, { fire: f % 8 < 5, aimX: m.x, aimY: m.y + T.aim }); go(q); far = Math.max(far, Math.hypot(m.x - x0, m.y - y0) / A.gameUnits(id.split(':')[0]).px); }
  if (far < 4) { stuck++; by[h] = (by[h] || 0) + 1; if (V) { const c = Math.cos(m.th), q = Math.sin(m.th), b = m.P.box, pts = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [0, m.P.head], [b[0], 0], [b[2], 0]].map(([u, v]) => [m.x + u * c - v * q, m.y + u * q + v * c]);
    console.log('はさまった', '置いた所', x, y, '高さ', h, '今', s.mx(m.x).toFixed(1), s.my(m.y).toFixed(1), 'th', m.th.toFixed(2), '足', m.feet.map(f => f.st).join(), '地形の中の点', pts.map((p, k) => { const r = A.solidAt(p[0], p[1]); return r ? k + ':(' + s.mx(p[0]).toFixed(0) + ',' + s.my(p[1]).toFixed(0) + ') 箱 横 ' + s.mx(r[0]).toFixed(0) + '〜' + s.mx(r[1]).toFixed(0) + ' 縦 ' + s.my(r[3]).toFixed(0) + '〜' + s.my(r[2]).toFixed(0) : ''; }).filter(Boolean).join(' ')); } } }
console.log(id, '低い所', spots.length, '｜試した', Math.min(N, spots.length ? N : 0), '｜はさまった', stuck, JSON.stringify(by));
