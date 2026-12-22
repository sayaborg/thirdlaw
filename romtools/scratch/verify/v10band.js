// 試作の場面 10：カメラを実機の状態 st_sc10_mid と同じ所（2068, 307）に置いて印を立てた時に出る種類 12 と、画面との位置（検証 329 章）
// 使い方：node romtools/scratch/verify/v10band.js
const path = '../../../', { play } = require(path + 'tests/world.js'), VS = require(path + 'src/vscene.js');
const w = play('v:10'), s = w.st, zone = (x, y) => x >= -16 && x < 272 && y >= -16 && y < 240 ? '中' : x >= -48 && x < 304 && y >= -48 && y < 272 ? '帯' : '外';
w.ghost = 1; const m = w.m, dx = s.X(2196) - m.x, dy = s.Y(435) - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; }
s.camL = 2068; s.camT = 307; s.flag12 = 1; VS.step(w, 1 / 60);
for (const o of s.todo) if (o.done) console.log('種類 ' + o.k.toString(16), '(' + o.x + ', ' + o.y + ')', '画面 (' + Math.round(o.x - s.camL) + ', ' + Math.round(o.y - s.camT) + ')', zone(o.x - s.camL, o.y - s.camT));
console.log('カメラ', s.camL, s.camT);
