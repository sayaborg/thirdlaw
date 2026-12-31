// lyescort.py の開発版の側。使い方：node lyescort.js 測る f
const { play, frame } = require('../../../tests/world.js'), PX = require('../../../src/sim.js').gameUnits('l').px, w = play('l:2', { enter: false });
for (let f = 0; f < +process.argv[2]; f++) { const s = w.st, m = w.m, e = s.escort; m.hp = m.hpMax || m.hp; if (f % 60 === 0) console.log(f, '送り', Math.round(s.camL), Math.round(s.camT), '画面', Math.round(s.mx(e.x) - s.camL), Math.round(s.my(e.y) - s.camT), '速', e.vx.toFixed(3), e.vy.toFixed(3), '耐', e.hp, '風', w.loose.filter(o => o.touch).length, '砂', w.loose.filter(o => o.pic === 'ldust').length);
  frame(w, { mx: 1, jump: f % 90 < 25, jumpPressed: f % 90 === 0, fire: f % 8 < 4, aimX: m.x + 40, aimY: m.y }); if (w.st !== s) break; }
