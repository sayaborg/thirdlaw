// レイノス2 の試作：自機を点から点へ運び（地形は無視）、名ざした置き場の行がいつ出るかを見る（検証 387 章）。
// 使い方：node … 面 横,縦（行の置き場） 道（0 か無し） 横:縦[:少なくともいるフレーム数] …
const { play, frame, put } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const [id, row, route, ...pts] = process.argv.slice(2), PX = S.gameUnits('l2').px, w = play(id, { enter: false }), s = w.st, [rx, ry] = row.split(',').map(Number);
w.ghost = 1;
const r = s.todo.find(t => t.o[0] === rx && t.o[1] === ry), at = () => `中心 ${s.camL + s.vw / 2 | 0},${s.camT + s.vh / 2 | 0} 限り ${s.lim.map(Math.round)}`;
console.log(id, JSON.stringify(r.o), '鍵', s.zn.K[r.o[10]]);
let x = s.mx(w.m.x), y = s.my(w.m.y), was = false, n = 0;
for (const p of pts) {
  const [gx, gy] = p.split(':').map(Number);
  let hold = +(p.split(':')[2] || 0);
  while ((hold-- > 0 || Math.abs(gx - x) > 6 || Math.abs(gy - y) > 6) && n < 20000) {
    x += Math.max(-6, Math.min(6, gx - x)); y += Math.max(-6, Math.min(6, gy - y)); n++;
    if (+route) s.route = +route;
    put(w, w.m.x + (x - s.mx(w.m.x)) * PX, w.m.y - (y - s.my(w.m.y)) * PX); w.m.vx = w.m.vy = 0; w.m.hp = 1e9; frame(w, {}); s.lost = null;
    if (n % 60 === 0) for (const e of [...w.enemies, ...s.act]) if (e.hp > 0 && !e.ally) e.hp = 0;
    if (!was && r.done) { was = true; console.log('  出た：', at()); }
  }
  console.log('  着', p, 'f' + n, at(), r.done ? '済' : 'まだ');
}
