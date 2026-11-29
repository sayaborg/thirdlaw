// 磁石の靴（無重力）：床へ近づくと着く、歩ける、跳ぶと離れる、床の端から出ると流れる
const S = require('../src/sim.js');
S.setWorld(S.G0); S.setGravity(0); S.P.aMag = S.G0; S.setEnemies([]);
S.setSolids([[-60, 60, 0, -10, 0]]);
const w = S.newWorld(); w.turret.on = false; w.turret.dead = 1e9; const m = w.m;
m.y = 6; m.vy = -2; m.feet.forEach(f => { f.st = 'AIR'; }); w.refVx = 0; w.refVy = 0;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null, noBrake: true }, o);
const on = () => m.feet.some(f => f.st === 'ST' || f.st === 'RL');
let t = 0, landT = null;
for (; t < 6; t += 1 / 240) { S.step(w, I({}), 1 / 240); if (on() && landT === null) landT = t; }
console.log('着く：', landT === null ? 'なし' : landT.toFixed(2) + ' 秒', '傾き', (m.th * 57.3).toFixed(1) + '°', '高さ', m.y.toFixed(2));
const x0 = m.x; for (let k = 0; k < 240 * 3; k++) S.step(w, I({ mx: 1 }), 1 / 240);
console.log('3 秒歩く：', (m.x - x0).toFixed(1) + ' m', '速さ', m.vx.toFixed(1) + ' m/s', '床に', on() ? '着いている' : '離れた');
for (let k = 0; k < 240 * 2; k++) S.step(w, I({}), 1 / 240);
for (let k = 0; k < 240 * 1.5; k++) S.step(w, I({ jump: k < 60, jumpPressed: k === 0 }), 1 / 240);
console.log('跳ぶ：', on() ? '着いたまま' : '離れた', '上向きの速さ', m.vy.toFixed(1) + ' m/s', '高さ', m.y.toFixed(1));
for (let k = 0; k < 240 * 2; k++) S.step(w, I({}), 1 / 240);
console.log('2 秒後', '高さ', m.y.toFixed(1), '速さ', m.vy.toFixed(2) + ' m/s（無重力なので減らない）');
// 床の端から歩いて出る
S.setSolids([[-20, 20, 0, -10, 0]]);
const w2 = S.newWorld(); w2.turret.on = false; w2.turret.dead = 1e9; const m2 = w2.m; m2.y = 6; m2.vy = -2; m2.x = 14; m2.feet.forEach(f => { f.st = 'AIR'; f.x = 14; });
const on2 = () => m2.feet.some(f => f.st === 'ST' || f.st === 'RL');
for (let k = 0; k < 240 * 3; k++) S.step(w2, I({}), 1 / 240);
let off = null; for (let k = 0; k < 240 * 4; k++) { S.step(w2, I({ mx: off === null ? 1 : 0 }), 1 / 240); if (!on2() && off === null) off = m2.x; }
console.log('端から出る：', off === null ? '出ない' : 'x ' + off.toFixed(1) + ' m で離れた', '速さ', m2.vx.toFixed(1), m2.vy.toFixed(1), '傾き', (m2.th * 57.3).toFixed(0) + '°');
