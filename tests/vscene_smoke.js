// 全部の面（面の表 STAGES）を、画面と同じ道で作って 900 フレームずつ動かし、例外と NaN が出ないことを確かめる（進行の中身は見ない）。
//  世界は tests/world.js の play（画面の reset と同じ）。1 歩は画面の繰り返し（page.html）と同じ順：係の入力 → 物理 → 係（無敵は w.ghost と md.ghost）。
//  設計の見直し 12 で、場面 4〜17・21〜27 の番号を回す形から、面の名前を全部回す形にした
const A = require('../src/sim.js'), { play, GM } = require('./world.js'); let bad = 0, n = 0;
for (const name in GM.STAGES) { const st = GM.STAGES[name], md = st.mod; if (st.has === false) continue; n++;
  try { const w = play(name); w.ghost = 1;
    for (let f = 0; f < 900; f++) { const m = w.m, inp = { mx: (f >> 7) & 1 ? 1 : 0, jump: f % 120 < 30, jumpPressed: f % 120 === 0, aimX: m.x + 10, aimY: m.y, fire: f % 9 === 0, cannon: false };
      A.step(w, md && md.input ? md.input(w, inp) : inp, 1 / 60); m.hp = m.hpMax; if (md) md.step(w, 1 / 60); if (md && md.ghost) md.ghost(w);
      if (!isFinite(m.x) || !isFinite(m.y)) throw new Error('NaN f' + f); if ((st.clear && st.clear(w)) || (st.lost && st.lost(w))) break; }
  } catch (e) { bad++; console.log(name + '：' + e.message); } }
console.log(bad ? 'NG ' + bad + ' 面' : 'ok（' + n + ' 面、例外なし）'); process.exit(bad ? 1 : 0);
