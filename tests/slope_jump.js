// 坂の途中で跳んで、倒れずに足が離れるか。ヴァルケン場面 12 の 45 度の坂 7 か所を、歩き・ダッシュで上りと下りに走り、坂の始めから 0・8・16・24 px で、短く・長く跳ぶ
//  坂を過ぎた先で、勢いのまま壁へぶつかった時（1 f で秒速 15 m 以上を失う）は、そこで見るのをやめる
//  坂を上る間は、縦へ蹴る力が坂に押し返される。車輪が前へ押せる分では足りないので、前の車輪を重心の先へ出して受ける。蹴る間の傾きも、蹴る強さとの比で決める（sim.js の gL）
const A = require('../src/sim.js'), { play, frame, put } = require('./world.js');
const AT = [[1300, 100, -1], [3652, 100, 1], [3908, 100, -1], [4228, 100, 1], [4468, 100, -1], [1124, 160, 1], [3636, 160, 1]];
let bad = 0, fallen = 0;
for (const [name, from, dash] of [['歩き', 60, false], ['ダッシュ', 160, true]]) for (const up of [1, -1]) { let fell = 0, stay = 0, n = 0;
  for (const [x, y, k] of AT) for (let q = 0; q < 4; q++) for (const hold of [2, 18]) {
    const w = play('v:12', { enter: false }), s = w.st, m = w.m, h = m.y - A.groundAt(m.x, m.y), d = up * k, x0 = s.X(x - d * from); let down = false, off = false, crash = false;
    const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; const v = m.vx; frame(w, { aimX: m.x + 30 * d, aimY: m.y, ...i }); crash ||= Math.abs(v) - Math.abs(m.vx) >= 15; down ||= !crash && (m.fallen || Math.abs(m.th) > 1.2); off ||= m.feet.every(f => f.st === 'AIR'); };
    put(w, x0, A.groundAt(x0, s.Y(y) + 3) + h + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 40; f++) step({});
    let f = 0; while (f < 240 && (s.mx(m.x) - (x + d * q * 8)) * d < 0) { step({ mx: d, dash }); f++; }
    off = false; for (let g = 0; g < 60; g++) step({ mx: d, dash, jump: g < hold, jumpPressed: g === 0 }); if (f >= 240 || !off) stay++;
    for (let g = 0; g < 90; g++) step({}); if (down) fell++; n++; }
  fallen += fell; bad += stay; console.log(`${name}の${up > 0 ? '上り' : '下り'}：倒れた ${fell}、跳べない ${stay} / ${n}`); }
const ok = !bad && !fallen; console.log(`${ok ? 'OK' : 'NG'} 合わせて 倒れた ${fallen} / 224`); process.exit(ok ? 0 : 1);
