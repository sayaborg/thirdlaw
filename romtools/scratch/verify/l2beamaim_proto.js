// 試作：R11 の部品 110・111 の砲の向きを、自機の高さを変えながら書く（検証 433 章。428.3・428.4 の照らし）
// 使い方：node romtools/scratch/verify/l2beamaim_proto.js [段 0|1]   段は強さの段 e.tier
const { play, put, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = A.PXM, T = +(process.argv[2] || 0);
const VS = require('../../../src/vscene.js'), w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = 1; VS.kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; });   // R11 だけを置く（l2r11line_proto.js と同じ）
const e = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: A.pxBoxes([22 * PX, 14 * PX], 1), x: m.x, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(e); w.enemies.push(e); m.x += 400 * PX;
for (let i = 0; i < 8; i++) GM.tick(w, {});
e.tier = T; const X = e.x, L = [[], []]; let prev = [0, 0];
for (let f = 0; f < 1400; f++) { e.x = X; e.vx = 0; e.face = 1; e.hp = 1e9; for (const p of e.parts) if (p.hp > 0 && !p.pass) p.hp = Math.max(p.hp, 1e6);
  m.x = X + (f < 700 ? 400 : -400) * PX; m.y = e.y + (Math.floor(f / 100) % 2 ? 90 : 10) * PX; m.vx = m.vy = 0; m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {});
  [1, 2].forEach((k, j) => { const c = e.gc[k], a = Math.round(e.parts[k].arm); if (a !== prev[j]) { const d = a - prev[j], q = L[j][L[j].length - 1]; if (q && q[3] === d && q[1] === f - 1) q[1] = f, q[2] = a; else L[j].push([f, f, a, d, JSON.stringify(c)]); prev[j] = a; } }); }
for (const j of [0, 1]) console.log('部品', 110 + j, '段', T, '［始めの f, 終わりの f, 終わりの向き, 1 f の動き, 数え］', L[j].slice(0, 12).map(q => q.join(' ')).join(' ｜ '));
