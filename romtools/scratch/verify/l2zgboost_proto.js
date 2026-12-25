// 任務7で気流の段を固定し、入力後50フレームの移動を測る。下向きが正。原作は l2zgboost.py。
const {play, frame} = require('../../../tests/world.js');
const {px} = require('../../../src/sim.js').gameUnits('l2');

function measure(pull, name, input) {
  const w = play('l2:7', {enter: false}), {m, st} = w;
  function step(keys) {
    frame(w, {aimX: m.x + 30, aimY: m.y + 1, ...keys});
  }
  for (let f = 0; f < 20; f++) step();
  st.pull = pull;
  st.airV = pull / 4;
  step();
  const y = m.y, hp = m.hp, dist = [0];
  for (let f = 0; f < 50; f++) {
    step(input);
    dist.push((y - m.y) / px);
  }
  if (m.hp !== hp || st.airV !== pull / 4) throw new Error('被弾または気流の変化');
  const speed = [0, 10, 20, 30, 45].map(i => +((dist[i + 5] - dist[i]) / 5).toFixed(2));
  console.log('段', pull, name, '動いた縦', Math.round(dist[50]), '縦の速さ', speed, '熱', Math.round((1 - m.fuel) * 12544));
}

for (const arg of process.argv.length > 2 ? process.argv.slice(2) : [0, 16]) {
  const n = Number(arg);
  if (!Number.isInteger(n) || n < 0 || n > 31) throw new Error('気流の段は0〜31');
  measure(n, '離す', {});
  measure(n, '上', {my: 1});
  measure(n, '上＋跳ぶ', {my: 1, jump: true, idleAim: true});
  measure(n, '右＋跳ぶ', {mx: 1, jump: true});
}
