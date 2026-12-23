// 試作：レイノスの歩く敵の砲弾（$567E。爆発 ly1 付き）で自機が受ける傷の合計（検証 493 章）。使い方：node lyshell_proto.js
// 自機を立たせ、前から横 2 px/f の砲弾を、体の高さを変えて 1 発ずつ当て、耐久の減り（作品の単位）を f と一緒に出す。原作は 3＋1＋1（検証 323.2）
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), PX = 0.14;
for (const key of ['', 'right']) for (const dy of [-20, -16, -12, -8, -4, 0, 4, 8, 12, 16]) { const T = []; for (const lead of [0, 4, 8, 12]) {   // lead：撃つまでの待ち f（爆発の傷は 16 f ごとの拍子なので、4 通りの時で）
  const w = play('l:2', { enter: false }), m = w.m; for (let f = 0; f < 90 + lead; f++) { w.enemies.length = 0; w.shots.length = 0; frame(w, {}); }
  const hp = () => A.hpN ? A.hpN(w) : m.hp; let h = hp(), sum = 0; const L = []; w.shots.length = 0;
  A.foeShot(w, m.x + 80 * PX, m.y + dy * PX, -2, 0, 3, { se: null, bl: 'ly1' });
  for (let f = 0; f < 160; f++) { w.enemies.length = 0; frame(w, key && f > 20 ? { [key]: 1 } : {}); const n = hp(); if (n < h - 1e-6) { L.push('f' + f + ' −' + (h - n).toFixed(1)); sum += h - n; } h = n; }
  T.push(sum.toFixed(0) + '（' + (L.map(q => q.replace(/f\d+ −(\d+).*/, '$1')).join('＋') || '—') + '）'); }
  console.log('動き', key || '立つ', '高さ', dy, 'px（上が＋）→', T.join('　'));
}
