// 検証 570：試作で、倒したあと・去る間・奥の段の物（場面 10 の走る物、任務 3 の 5 人目の残骸）に自機の弾の点を重ね、弾が消えるか・傷が残るか・どこに当たりがあるかを見る。使い方：node afterdead_proto.js
const { play, frame, meet } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), GM = require('../../../src/game.js'), PX = A.PXM;
const show = (n, w, e) => { if (!e) return console.log(n, '物が出ない'); const s = w.st, hit = []; const px = s.mx(1) - s.mx(0);
  for (let dx = -160; dx <= 336; dx += 8) for (let dy = -128; dy <= 128; dy += 8) if (A.hitEn(e, e.x + dx / px, e.y + dy / px)) hit.push([dx, dy]);
  const f = k => hit.map(h => h[k]); console.log(n, e.type, 'hp', +e.hp.toFixed(1), 'inv', !!e.inv, '当たる点', hit.length, hit.length ? '横 ' + Math.min(...f(0)) + '〜' + Math.max(...f(0)) + '、上が正の縦 ' + Math.min(...f(1)) + '〜' + Math.max(...f(1)) : '（抜ける）'); };
{ const w = play('v:10', { enter: false }), s = w.st; meet(w, s.todo.find(o => o.k === 0x5C)); show('v:10', w, w.enemies.find(e => e.type === 'v10run')); }
{ const w = play('l2:3', { enter: false }), s = w.st; for (let f = 0; f < 60000 && !(s.foe && s.foe.down); f++) { w.m.hp = 1e9; frame(w, {}); if (s.foe && !A.waiting(w) && s.foe.hp > 1 && !s.foe.down) s.foe.hp = 0; }
  if (s.foe) { show('l2:3 試合 ' + (s.round + 1) + ' 倒した直後', w, s.foe); for (let k = 0; k < 2; k++) { for (let f = 0; f < 60; f++) frame(w, {}); if (s.foe) show('  ＋' + 60 * (k + 1) + ' f', w, s.foe); }
    const r = s.round; for (let f = 0; f < 30000 && !(s.foe && s.foe.down && s.round > r); f++) { w.m.hp = 1e9; frame(w, {}); if (s.foe && !A.waiting(w) && s.foe.hp > 1 && !s.foe.down) s.foe.hp = 0; } if (s.foe) show('l2:3 試合 ' + (s.round + 1), w, s.foe); } else console.log('l2:3 段のある相手まで行かない', s.round); }
