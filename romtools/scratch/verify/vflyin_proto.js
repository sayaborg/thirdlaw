// 試作：場面 11 の飛ぶボスの出入り（検証 445 章）。始まりからの f と画面の位置、倒したあと落ちる向き
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
for (const side of [1, -1]) { const w = play('v:11', { enter: false }), s = w.st, m = w.m, b = s.boss; w.ghost = 1; let last, dead = 0, t0;
  for (let f = 0; f < 3000; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {}); const p = [s.mx(b.x) - s.camL, s.my(b.y) - s.camT].map(Math.round);
    if (b.ph !== last) { console.log('側', side, 'f', f, '段', last, '→', b.ph, '画面', p.join(','), '向き', b.face); last = b.ph; if (b.ph === 'fall') t0 = f; }
    if ((b.ph === 0 || b.ph === 2) && !dead && f > 900 && b.face === side) { dead = 1; b.hp = 0; S.felled(w, b); }
    if (t0 && (f - t0) % 60 === 0) console.log('  落ちて', f - t0, 'f 画面', p.join(','), '速さ', b.vxp.toFixed(2), b.vyp.toFixed(2), '向き', b.face);
    if (dead && b.hp <= 0) break; } }
