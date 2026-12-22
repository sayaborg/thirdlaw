// 試作：無重力の面で、自機が床に足を着けたあと離れられるか（検証 382 章）。床の上 1.5 m に置き、下へ噴いて着け、60 f 待って、上へ・横へ・跳ぶを 120 f 入れる。
// 使い方：node romtools/scratch/verify/zgfloor_proto.js
const A = require('../../../src/sim.js'), { play, frame, put, GM } = require('../../../tests/world.js');
for (const id of Object.keys(GM.STAGES)) { let w = play(id, { enter: false }); w.ghost = false; frame(w, {}); if (A.getG() !== 0) continue; const PX = (A.gameUnits(['v', 'l', 'l2'].includes(id.split(':')[0]) ? id.split(':')[0] : 'v').px), s = w.st || {}; const X0 = w.m.x, Y0 = w.m.y; let at = null;
  for (let d = 0; d < 400 && !at; d += 8) for (const sg of [1, -1]) for (const up of [0, 60, -60]) { const x = X0 + sg * d * PX, y = Y0 + up * PX, g = A.groundAt(x, y); if (!at && g > -1e6 && y - g < 200 * PX && !A.solidAt(x, g + 3) && !A.solidAt(x, g + 6)) at = [x, g]; }
  if (!at) { console.log(id, '磁石', !!w.aMag, '近くに床が見つからない'); continue; }
  const o = []; for (const [n, inp] of [['上', { my: 1 }], ['右', { mx: 1 }], ['跳ぶ', { jump: true }]]) { w = play(id, { enter: false }); const m = w.m; frame(w, {}); put(w, at[0], at[1] + m.P.hStand - m.P.hip[1] + 1.5); m.vx = m.vy = 0; let k = 0; const air = () => m.feet.every(f => f.st === 'AIR');
    for (; k < 400 && (k < 20 || air()); k++) { m.hp = 1e9; frame(w, { my: -1 }); } for (let i = 0; i < 60; i++) { m.hp = 1e9; frame(w, {}); } const y = m.y, x = m.x, st = m.feet.map(f => f.st).join('・'); for (let i = 0; i < 120; i++) { m.hp = 1e9; frame(w, { ...inp, jumpPressed: !!inp.jump && i === 0 }); } o.push(n + '：着くまで ' + (k < 400 ? k + ' f' : '着かず') + '（足 ' + st + '）→ 横 ' + (m.x - x).toFixed(1) + '・縦 ' + (m.y - y).toFixed(1) + ' m（足 ' + m.feet.map(f => f.st).join('・') + '）'); }
  console.log(id, '磁石', !!w.aMag, o.join('　')); }
