// 試作：場面 11 の飛ぶボスが居る画面の範囲（検証 445 章。vfly11range.py と並べる）
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'); const w = play('v:11', { enter: false }), s = w.st, m = w.m, b = s.boss, X = [], Y = []; w.ghost = 1;
for (let f = 0; f < 4000; f++) { m.hp = m.hpMax; s.harm = 0; for (let i = 0; i < 4; i++) GM.tick(w, { mx: (f / 90 | 0) % 2 ? 1 : -1 }); if ([0, 1, 2].includes(b.ph) && f > 800) { X.push(s.mx(b.x) - s.camL); Y.push(s.my(b.y) - s.camT); } }
const q = a => { a.sort((x, y) => x - y); return [0, .1, .5, .9, .9999].map(k => a[Math.floor(k * a.length)].toFixed(0)).join('・'); }; console.log('試作', X.length, 'f　縦', q(Y), '横', q(X));
