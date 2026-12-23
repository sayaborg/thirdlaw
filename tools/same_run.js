// 動きを変えない直しの確かめ（設計の見直し 103）：面を 40 秒動かし、毎 f の自機と物の位置・傾き・耐久力の並びから照合の値を出す。前の版と同じ値なら、動きは 1 bit も変わっていない
//  使い方：node tools/same_run.js 面 [面 …]。前の版は git archive で別の場所に出し、ROOT=版の根（絶対の道）を付けて同じ面を流して比べる。全部の面は xargs -P で分ける
const R = process.env.ROOT || require('path').resolve(__dirname, '..'), { play, frame } = require(R + '/tests/world.js'), crypto = require('crypto');
for (const id of process.argv.slice(2)) { const h = crypto.createHash('md5'), w = play(id, { enter: false }), s = w.st || {}; w.ghost = 1;
  for (let f = 0; f < 2400 && !s.lost && !s.clear; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: f % 900 < 700 ? 1 : -1, jump: f % 180 < 40, jumpPressed: f % 180 === 0 });
    h.update([w.m.x, w.m.y, w.m.th, ...w.enemies.flatMap(e => [e.x, e.y, e.hp])].join()); }
  console.log(id, h.digest('hex').slice(0, 12)); }
