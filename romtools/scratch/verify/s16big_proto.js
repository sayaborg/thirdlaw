// 試作のヴァルケン場面 16：ふつうに走らせて、大型の敵（v16big）が出るか、クリアまで行くか、カメラの縦がどうなるかを見る（検証 383 章）
// 使い方：node romtools/scratch/verify/s16big_proto.js [試作の根]   ほかの版は git archive で取り出した根を渡す
const R = require('path').resolve(process.argv[2] || '.'), { play, frame } = require(R + '/tests/world.js');
for (const [name, every, len] of [['右だけ', 0, 0], ['90 f ごとに跳ぶ', 90, 30], ['140 f ごとに跳ぶ', 140, 30], ['60 f ごとに跳ぶ', 60, 40], ['噴きつづけて浮く', 1, 1]]) {
  const w = play('v:16', { enter: false }), s = w.st; let big = null, at = {}, end = '';
  for (let f = 0; f < 20000 && !end; f++) { w.m.hp = w.m.hpMax; const J = every && f % every < len;
    frame(w, { mx: 1, jump: !!J, jumpPressed: !!J && f % every === 0 && (every > 1 || f === 0) });
    for (const x of [9000, 10056, 17900]) if (s.camL >= x && !at[x]) at[x] = Math.round(s.camT);
    if (s.big && !big) big = [f, Math.round(s.camL), Math.round(s.camT)];
    if (s.lost) end = '失敗：' + s.lost + ' f ' + f + ' カメラ ' + Math.round(s.camL); if (s.next) end = 'クリア f ' + f; }
  console.log(name, '｜大型が出た時 [f, カメラ横, 縦]', JSON.stringify(big), '｜カメラの縦（横 9000・10056・17900）', JSON.stringify(at), '｜', end || '20000 f たっても終わらない（カメラ ' + Math.round(s.camL) + '）');
}
