// 試作：場面 17 の腕を壊した時に、倒した数の H が落ちるか（検証 531 章）。今のままと、欄 kc を足した時を比べる
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const kc of [0, 1]) {
  const w = W.play('v:17', { enter: false }), arm = w.st.arm; if (kc) arm.kc = 1;
  const items = () => (w.items || []).length; for (let i = 0; i < 10; i++) W.frame(w, {});
  const a = items(); arm.hp = 0; A.felled(w, arm); let mx = 0; for (let i = 0; i < 60; i++) { W.frame(w, {}); mx = Math.max(mx, items()); }
  console.log('kc', kc, '腕', arm.vart, 'アイテム 前', a, '後の最大', mx, (w.items || []).map(q => q.kind || q.type || JSON.stringify(q).slice(0, 80)));
}
