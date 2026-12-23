// 試作：レイノスの各場面で、画面の右端が見せてよい限り（s.lim[1]）と、原作の限り（幅−64。4c は幅−16）の差（検証 526 章。実機は lyrightlim.py）
const { play } = require('../../../tests/world.js');
for (const n of ['2', '3', '4a', '4b', '4c', '5', '6a', '6b', '6c', '7a', '7b', '8a', '8b', '8c']) { const s = play('l:' + n, { enter: false }).st, o = n === '3' ? null : s.W - (n === '4c' ? 16 : 64);
  console.log('l:' + n, '幅', s.W, '試作の右端', s.lim[1], '原作の右端', o == null ? '別の送り' : o, 'カメラの限り 試作', s.lim[1] - 320, '原作', o == null ? '-' : o - 321); }
