// 試作：自機の姿勢ごとに、撃った弾の出る所（前 px・低い方の足から上 px）と胴の高さ（検証 444 章）。使い方：node posemuzzle_proto.js 面…
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const med = a => { a.sort((x, y) => x - y); return `${a[0].toFixed(0)}〜${a[a.length - 1].toFixed(0)}（中央 ${a[a.length >> 1].toFixed(1)}）`; };
for (const id of process.argv.slice(2)) for (const [n, pad] of Object.entries({ 立つ: {}, 歩く: { mx: 1 }, 走る: { mx: 1, dash: true }, しゃがむ: { crouch: true } })) {
  const w = play(id, { enter: false }), m = w.m, px = S.GAME_U[w.game].px, X = [], Y = []; w.ghost = 1; let seen = new Set(w.shots);
  for (let i = 0; i < 4 * 300; i++) { m.hp = m.hpMax; const on = i > 480; GM.tick(w, Object.assign({ aimX: m.x + 100, aimY: m.y, fire: on }, i > 240 ? pad : {}));
    for (const s of w.shots) if (!seen.has(s)) { seen.add(s); if (!on || !s.own && s.own !== undefined && s.eJ) continue; const dx = (s.x - m.x) / px, dy = (s.y - Math.min(...m.feet.map(q => q.y))) / px; if (Math.abs(dx) < 70 && Math.abs(dy) < 70) { X.push(dx); Y.push(dy); } } }
  console.log(`${id} ${n}：${X.length} 発`, X.length ? `前 ${med(X)}　上 ${med(Y)}` : ''); }
