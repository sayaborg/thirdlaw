// 試作：敵の弾が自機に当たる広さ（検証 546）。弾を自機の足もとから (dx, dy) px に止めて置き、当たる端を見る。node foebox_proto.js 面 弾の絵 傷
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const [id, r] = [process.argv[2] || 'v:11', +(process.argv[3] || 0)], w = W.play(id, { enter: false }), m = w.m, px = S.gameUnits(id.split(':')[0]).px;
for (let i = 0; i < 60; i++) W.frame(w, {});
const hit = (dx, dy) => { const x = m.x + dx * px, y = m.y + dy * px; return r ? S.touchMe(w, [x - r * px, y - r * px, x + r * px, y + r * px]) : S.bodyHit(m, m.P, x, y); };
const R = []; for (const dy of [30, 20, 10, 0, -10, -20, -30]) { const h = []; for (let d = -60; d <= 60; d++) if (hit(d, dy)) h.push(d); R.push('縦 ' + dy + '：' + (h.length ? h[0] + '〜' + h[h.length - 1] : 'なし')); }
const v = []; for (let d = -70; d <= 70; d++) if (hit(0, d)) v.push(d);
console.log(id, r ? '箱 ±' + r : '点', '縦の端', v[0], v[v.length - 1], R.join(' / '));
