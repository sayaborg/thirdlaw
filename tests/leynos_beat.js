// レイノスの操縦の拍子（$F0CE。検証 14 章。試作 235）：種類 2（拍子ごとに必ず撃つ）の機体が 256 f に撃つ f を、面の値ごとに数える
const K = require('../src/leynos1.js').kit, S = require('../src/sim.js');
const out = []; let ok = true;
const want = { 1: [0, 64, 128, 192], 6: [0, 32, 64, 96, 128, 160, 192, 224], 8: [0, 16, 64, 80, 128, 144, 192, 208] };
for (const face of [1, 6, 8]) {
  const w = { m: { x: 0, y: 0 }, enemies: [], st: { beat: K.GRADE[0].beat[K.BEAT[face]] } }, en = { ptype: 2, pt: -1, pd: 1 }, em = Object.assign(S.newWorld(S.PSETS.lysuit).m, { x: 10, y: 0, vx: 5 }), at = [];
  for (let f = 0; f < 256; f++) { en.fire = 0; K.pilot(w, en, em, 1 / 60); if (en.fire) at.push(en.pt & 255); }
  const r = JSON.stringify(at) === JSON.stringify(want[face]); ok = ok && r;
  out.push(face + ' 面目（$F0CE ＝ ' + K.GRADE[0].beat[K.BEAT[face]].toString(16).toUpperCase() + '）：撃つ f の数え ' + at.join('・') + (r ? '' : '　NG（原作 ' + want[face].join('・') + '）'));
}
console.log(out.join('\n')); console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
