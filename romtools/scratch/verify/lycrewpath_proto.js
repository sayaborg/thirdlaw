// 試作：面の始めにいる味方 3 機の画面の横・縦・宙か地か（検証 604 章、試作 640 の照らし）。使い方：node romtools/scratch/verify/lycrewpath_proto.js 面 f の数
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const w = play(process.argv[2]), s = w.st; let L = null;
for (let f = 0; f <= +process.argv[3]; f++) { w.m.hp = w.m.hpMax; frame(w, {}); L = L || w.enemies.filter(e => e.ally && e.pset && !e.fix);
  if (f % 20 === 0) console.log(f, 's.f', s.f, 'カメラ', Math.round(s.camL), ...L.map(e => w.enemies.includes(e) ? '（' + Math.round(s.mx(e.x) - s.camL) + ',' + Math.round(s.my(e.y) - s.camT) + (e.w && A.inAir(e.w.m) ? ' 宙' : ' 地') + (e.mode ? ' ' + e.mode : '') + '）' : '—')); if (!L.some(e => w.enemies.includes(e))) break; }
