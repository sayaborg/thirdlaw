// 試作：レイノス2 任務 1 の最後の敵が出てから寄ってくるまで（検証 459 章。実機は r11enter.py）。自機は地図の中心 6528 px をこえた所に置く
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'); const w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = 1; let t = -1;
for (let f = 0; f < 12000 && t < 400; f++) { if (!s.boss5 && s.mx(m.x) < 6560) { m.x += 6 * A.PXM; m.vy = Math.max(0, m.vy); } for (let i = 0; i < 4; i++) GM.tick(w, {}); m.hp = m.hpMax; if (!s.boss5) { for (const e of w.enemies) if (!e.ally && !e.inv && e.hp > 0) A.harmEn(w, e, 1e15); continue; }
  const e = s.boss5; t++; if (t % 20 === 0) console.log('＋' + t, '自機から', (s.mx(e.x) - s.mx(m.x)).toFixed(0), (s.my(e.y) - s.my(m.y)).toFixed(0), '画面の中心から', (s.mx(e.x) - s.camL - A.GAME_U.l2.ow / 2).toFixed(0), '地図', s.mx(e.x).toFixed(0), s.my(e.y).toFixed(0), '速さ', ((e.vx || 0) / 60).toFixed(2)); }
console.log('出たか', !!s.boss5, '横', s.mx(m.x));
