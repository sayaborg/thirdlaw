// 試作：低い天井の下で、歩き（ダッシュ）ながら長く押して跳んだ時に倒れるか。天井の高さ（立った頭からのすき間 m）と押す長さを変えて数える（検証 654 章）。使い方：node roofhop_proto.js 版の置き場 …
for (const R of process.argv.slice(2)) { const S = require(require('path').resolve(R) + '/src/sim.js'), DT = 1 / 240, o = [];
  for (const set of ['valken', 'leynos', 'l2']) for (const dash of [false, true]) { let n = 0, bad = []; S.setWorld(S.G0); const w0 = S.newWorld(S.PSETS[set]), P = w0.m.P, stand = P.hStand - P.hip[1] + P.head;
      for (const gap of [0.5, 1, 1.5, 2, 3, 4, 6, 8]) { let f0 = 0; for (const hold of [0.05, 0.3, 1]) for (const at of [2, 2.1, 2.2, 2.3]) { S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50], [-1e4, 1e4, 1e3, stand + gap]]); if (S.setEnemies) S.setEnemies([]); const w = S.newWorld(S.PSETS[set]), m = w.m; m.hp = m.hpMax = 1e9; let f = 0;
          for (let k = 0; k < 7 * 240; k++) { const t = k / 240; m.hp = 1e9; S.step(w, { mx: t > 0.7 ? 1 : 0, dash: dash && t > 0.7, jump: t > at && t < at + hold, jumpPressed: t > at && t < at + 0.02, aimX: m.x + 30, aimY: m.y }, DT); if (m.fallen) f = 1; } n++; f0 += f; } bad.push(f0); }
      o.push(`${set}${dash ? ' ダッシュ' : ' 歩き'} ${bad.join(',')}`); }
  console.log(R.split('/').pop(), 'すき間 0.5・1・1.5・2・3・4・6・8 m で倒れた回数（12 回ずつ）：', o.join(' | ')); }
