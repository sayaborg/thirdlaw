// 試作：placevisit_proto.js で出なかった行を、行ごとに面の始めからやり直して訪ねる（検証 387 章）。
//  行の左 DX px の所へ同じ高さで着き、行の右 300 px まで進み、また左へ戻る（配置表は画面の動きで引くので、止まった自機を置くだけでは出ない）。
//  L2 の条件つきの行（要塞の道）は、道の印 s.route をその行の値にして訪ねる（条件が立てば出るか、だけを見る）。敵は出てから 60 f で倒し、枠を空ける。
// 使い方：node … 面 種類:横:縦 [種類:横:縦 …]
const { play, frame, put } = require('../../../tests/world.js'), { gameUnits } = require('../../../src/sim.js'), id = process.argv[2], PX = gameUnits(id.split(':')[0]).px, SP = 6;
for (const q of process.argv.slice(3)) { const [k, X, Y] = q.split(':'), w = play(id, { enter: false }), s = w.st; w.ghost = 1; for (let f = 0; f < 5; f++) frame(w, {});
  const T = s.todo.map(t => t.o ? { k: t.o[7] || t.o[2], x: t.o[0], y: t.o[1], t, need: t.o[9] } : { k: t.k.toString(16), x: t.x, y: t.y, t }), r = T.find(r => r.k === k && r.x === +X && r.y === +Y); if (!r) { console.log(q, '行が無い'); continue; }
  const age = new Map(); let f = 0, best = [1e9, 1e9], res = '出ない', why = '', near = 1e9;
  const go = (gx, gy, lim) => { for (let i = 0; i < lim && !r.t.done; i++) { const px = s.mx(w.m.x), py = s.my(w.m.y), dx = Math.max(-SP, Math.min(SP, gx - px)), dy = Math.max(-SP, Math.min(SP, gy - py)); if (Math.abs(gx - px) < 2 && Math.abs(gy - py) < 2) return 1; if (r.need) s.route = r.need[1]; put(w, w.m.x + dx * PX, w.m.y - dy * PX); w.m.hp = 1e9; w.m.vx = w.m.vy = 0; frame(w, {}); f++;
      const cx = s.camL + s.vw / 2, cy = s.camT + s.vh / 2, d = Math.max(Math.abs(cx - r.x), Math.abs(cy - r.y)); if (d < near) { near = d; best = [cx - r.x | 0, cy - r.y | 0]; }
      for (const e of [...w.enemies, ...(s.act || [])]) { const a = (age.get(e) || 0) + 1; age.set(e, a); if (a > 60 && e.hp > 0 && !e.ally && !e.inv) e.hp = 0; } if (s.lost) { why = s.lost; s.lost = null; } if (s.clear || s.next) { why = '面が終わった'; return 0; } } return 0; };
  const a = go(+X - 700, +Y, 6000); go(+X + 300, +Y, 1500); go(+X - 700, +Y, 1500); go(+X + 300, +Y - 150, 1500); go(+X - 700, +Y + 150, 1500);
  if (r.t.done) res = '出た'; console.log(id, q, res, 'f', f, '画面の中心がいちばん近い時の差', best.join(','), r.need ? '条件 ' + r.need.join('/') : '', why, '限り', s.lim ? s.lim.map(Math.round).join(',') : [s.limL, s.limR].join(',')); }
