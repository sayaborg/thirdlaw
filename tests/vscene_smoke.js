// 場面 4〜17・21〜27 を、それぞれ 900 フレームずつ動かして、例外と NaN が出ないことを確かめる（進行の中身は見ない）。
const A = require('../src/sim.js'), VS = require('../src/vscene.js'); let bad = 0;
for (const n of [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27]) {
  try { A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, n); w.ghost = 1;
    for (let f = 0; f < 900; f++) { const m = w.m; A.step(w, { mx: (f >> 7) & 1 ? 1 : 0, jump: f % 120 < 30, jumpPressed: f % 120 === 0, aimX: m.x + 10, aimY: m.y, fire: f % 9 === 0, cannon: false }, 1 / 60); VS.step(w, 1 / 60); m.hp = 256;
      if (!isFinite(m.x) || !isFinite(m.y)) throw new Error('NaN f' + f); if (s.next || s.ending) break; }
  } catch (e) { bad++; console.log('場面 ' + n + '：' + e.message); } }
console.log(bad ? 'NG ' + bad + ' 場面' : 'ok（21 場面、例外なし）'); process.exit(bad ? 1 : 0);
