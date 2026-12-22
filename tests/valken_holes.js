// ヴァルケン：置き場の副番号ごとの行（検証 370。試作 392）。場面 10 の長い敵（種類 58）の穴と、ステージ2 の岩に載った砲台（種類 26 の副番号 2）。node tests/valken_holes.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const at = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; m.vx = m.vy = m.om = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
// 穴の行の原作の値：[箱の真ん中（穴から px）, 始めの向き（256 で 1 周）, 出るまで f, 速さ px/f]
const ROW = { 0: [[0, -64], 0x00, 32, 2], 2: [[72, -72], 0x20, 8, 2], 4: [[64, 0], 0x40, 64, 2], 6: [[72, 72], 0x60, 8, 2], 8: [[0, 64], 0x80, 8, 2], 10: [[-72, 72], 0xA0, 7, 2], 12: [[-64, 0], 0xC0, 6, 2], 14: [[-72, -72], 0xE0, 16, 0.875] };
const bad = []; let n = 0;
for (const sub in ROW) { const [c, a8, wait, v] = ROW[sub], w = play('v:10', { enter: false }), s = w.st; w.ghost = true; frame(w, {}); const o = s.todo.find(o => o.k === 0x58 && o.sub === +sub); s.todo = [o]; n++;
  let f = 0; for (; f < 200 && !s.worm; f++) { at(w, s.X(o.x + c[0]), s.Y(o.y + c[1])); frame(w, {}); } const e = s.worm; if (!e) { bad.push(sub + '：出ない'); continue; }
  const p = [e.x, e.y], a = e.ang; for (let i = 0; i < 10; i++) { at(w, s.X(o.x + c[0]), s.Y(o.y + c[1])); frame(w, {}); } const sp = Math.hypot(e.x - p[0], e.y - p[1]) / PX / 10, da = Math.abs(Math.atan2(Math.sin(a - S.a256(a8)), Math.cos(a - S.a256(a8))));
  if (!(Math.abs(f - wait) <= 3 && da < 0.05 && Math.abs(sp - v) < 0.03)) bad.push(sub + '：' + f + ' f・向きの差 ' + da.toFixed(2) + '・' + sp.toFixed(2)); }
say(!bad.length && n === 8, '長い敵の穴 8 通り：出るまでの f・始めの向き・速さが行のとおり' + (bad.length ? '……違う ' + bad.join(' ') : ''));
{ const w = play('v:10', { enter: false }), s = w.st; w.ghost = true; frame(w, {}); const o = s.todo.find(o => o.k === 0x58 && o.sub === 2); s.todo = [o]; for (let f = 0; f < 200; f++) { at(w, s.X(o.x - 72), s.Y(o.y - 72)); frame(w, {}); } say(!s.worm, '副番号 2 の穴：反対の側（左上）にいる間は出ない'); }
{ const T = require('../src/stage2.js'), hit = sub => { const w = play('v:1'), m = w.m; for (let f = 0; f < 30; f++) frame(w, {}); w.enemies = []; T.spawn(w, [0x26, 8504, 184, sub]); const e = w.enemies[0]; e.x = m.x + 3 * PX; e.y = m.y; const h0 = S.hpN(w), b = S.enBox(e), wd = Math.round((b[2] - b[0]) / PX); frame(w, {}); return { dead: e.hp <= 0, hp: h0 - S.hpN(w), wd }; }, a = hit(0), b = hit(2);
  say(!a.dead && a.hp === 0 && a.wd === 24 && b.dead && Math.abs(b.hp - 16) < 1e-6 && b.wd === 32, '回る砲台に触れる：副番号 0 は箱 ' + a.wd + '・傷 ' + a.hp + '、2（岩に載っている）は箱 ' + b.wd + '・傷 ' + b.hp + '・壊れた ' + b.dead + '（原作 24・0、32・16・壊れる）'); }
