// 出てきて戦う所に着くまで、弾が抜ける敵（物の欄 afar。検証 477・478）。ヴァルケンの 3 種類：場面 8 の護衛（昇る・近づく間）、場面 7 の中ボス（姿が現れ終わるまで）、場面 11 の飛ぶボス（上がり終わるまで）。
//  毎 f、敵の体の真ん中に自機の弾を 1 発置き、傷を受け始める f を見る。始めの段では弾が消えずに抜けること、段が終わると当たることを確かめる
const { play, frame, put, GM } = require('./world.js'), S = require('../src/sim.js');
let ng = 0; const ok = (t, c) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) ng = 1; };
let walk = 0;   // 右へ歩く（中ボスは、自機が横を通りすぎると起きる）
const run = (id, find, set, want, name) => { const w = play(id, { enter: false }), s = w.st; w.ghost = 1; let t = -1, hp = 0, thru = 0, first = null; if (set) set(w, s);
  for (let i = 0; i < 1500 && first === null; i++) { const e = find(w, s); if (e) { if (t < 0) hp = e.hp; t++; const q = { x: e.x, y: e.w ? e.w.m.y : e.y, vx: 0, vy: 0, own: 1, E: 1, dmg: 1, life: 1, age: 0 }; w.shots.push(q); frame(w, {}); if (e.hp < hp) first = t; else if (w.shots.includes(q)) thru++; w.shots = w.shots.filter(k => k !== q); } else frame(w, { mx: walk }); w.m.hp = w.m.hpMax; }
  ok(`${name}：${first} f 目から当たる（原作 ${want}）。そのうち画面の中で弾が抜けた ${thru} f`, first !== null && Math.abs(first - want) <= 12 && thru >= 40); };
run('v:8', w => w.enemies.find(e => e.esc), null, 103, '場面 8 の護衛');
run('v:7', (w, s) => s.boss, (w, s) => { frame(w, {}); const o = s.todo.find(q => q.k === 0x30); o.done = 1; s.bossAt = o; const x = s.X(5424 - 60); put(w, x, S.groundAt(x, s.Y(0)) + 6); walk = 1; }, 71, '場面 7 の中ボス'); walk = 0;
run('v:11', (w, s) => s.boss && s.boss.ph !== 'wait' && s.boss, null, 161, '場面 11 の飛ぶボス');
process.exit(ng);
