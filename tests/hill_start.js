// 面の下り坂で立ち止まり、そこから下へ歩き出す・撃つ・撃ちながら歩き出しても倒れないか。レイノス第 1・2 面の 11 か所（傾き 0.5〜2）、坂の手前から坂の下まで 12〜18 通りずつ
//  原作は、どこも倒れずに歩き出す（romtools/scratch/verify/hillstart.py）
const A = require('../src/sim.js'), { play, frame, put } = require('./world.js');
const AT = { 'l:1': [[1072, 1104, 380], [1424, 1536, 380], [1872, 1952, 370], [2240, 2272, 350], [2656, 2816, 360]], 'l:2': [[448, 544, 380], [640, 912, 480], [976, 1056, 600], [2320, 2432, 480], [3520, 3568, 620], [4080, 4144, 640]] };
let fell = 0, all = 0;
for (const id in AT) for (const [name, go, fire] of [['歩く', 1, false], ['撃つ', 0, true], ['撃ちながら歩く', 1, true]]) { let f0 = 0, n = 0, far = 0;
  for (const [x0, x1, y] of AT[id]) for (let x = x0 - 24; x < x1; x += Math.max(4, (x1 - x0) / 12)) {
    const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y); let down = false;
    const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); down ||= m.fallen || Math.abs(m.th) > 1.2; };
    put(w, s.X(x), A.groundAt(s.X(x), s.Y(y)) + up + 0.1); m.vx = m.vy = 0;
    for (let f = 0; f < 60; f++) step({}); const from = s.mx(m.x);
    for (let f = 0; f < 120 && !down; f++) step({ mx: go, fire, firePressed: fire && f === 0 });
    n++; far += s.mx(m.x) - from; if (down) f0++; }
  fell += f0; all += n; console.log(`${id} ${name}：倒れた ${f0} / ${n}、2 秒で進んだ 平均 ${(far / n).toFixed(0)} px`); }
const ok = fell <= 3; console.log(`${ok ? 'OK' : 'NG'} 合わせて 倒れた ${fell} / ${all}（3 まで）`); process.exit(ok ? 0 : 1);
