// 試作：ヴァルケンの各場面で、耐久を 40 にした時に警告の会話（8805）が出るか（検証 527 章。実機は vlowwarn.py）
const { play, frame } = require('../../../tests/world.js'), o = [];
for (let n = 0; n < 18; n++) { const w = play('v:' + n, { enter: false }); let hit = 0; for (let f = 0; f < 300; f++) { w.m.hp = w.m.hpMax * (f < 60 ? 1 : 40 / 256); frame(w, {}); if (/損傷が大きい/.test(w.st.msg || '')) hit = hit || f; } o.push(n + '：' + (hit ? '出る(f' + hit + ')' : '出ない')); }
console.log(o.join(' '));
