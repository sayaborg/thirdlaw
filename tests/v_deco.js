// 飾り（当たりの無い、描くだけの物。試作 494）：ステージ1 の集まる火花・場面 4 の橋げた・場面 13 の火と煙・レイノス 8c の遠景。node tests/v_deco.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const PX = S.gameUnits('v').px, at = (w, x, y) => { put(w, w.st.X ? w.st.X(x) : x, w.st.Y ? w.st.Y(y) : y); w.m.vx = w.m.vy = 0; w.m.hp = w.m.hpMax || 1e9; };
{ const w = play('v:0', { enter: false }); w.ghost = 1; const [, x, y] = w.st.mo[0], B = require('../src/stage1boss.js'), cx = B.X(x), cy = B.Y(y), seen = new Map(); let n = 0;
  for (let f = 0; f < 260; f++) { put(w, cx - 60 * PX, cy); w.m.vx = w.m.vy = 0; frame(w, {}); for (const o of w.loose) if (o.pic === 'v1mote') { if (!seen.has(o)) { seen.set(o, []); n++; } seen.get(o).push([o.x, o.y]); } }
  const D = [...seen.values()].filter(q => q.length >= 14).map(q => { const e = q[q.length - 1], d = p => Math.min(...w.st.mo.map(m => Math.hypot(p[0] - B.X(m[1]), p[1] - B.Y(m[2])))) / PX; return [d(q[0]), d(e)]; });
  say(D.length > 50 && D.every(q => q[1] < 4.5), 'ステージ1 の火花：' + n + ' 個、始めの遠さ 最大 ' + Math.max(...D.map(q => q[0])).toFixed(0) + ' px、消える前の遠さ 最大 ' + Math.max(...D.map(q => q[1])).toFixed(1) + ' px'); }
{ const w = play('v:4', { enter: false }), s = w.st; w.ghost = 1; const b = s.d.bridges[0], n0 = w.deco.length, G = () => w.deco.filter(e => e.type === 'v4girder' && e.o.x === b[0]).length, L = []; let up = 0;
  for (let f = 0; f < 400; f++) { at(w, s.mx(w.m.x) + S.clamp(b[0] - 60 - s.mx(w.m.x), -3, 3), s.my(w.m.y) + S.clamp(b[1] - s.my(w.m.y), -3, 3)); const g = G(); frame(w, {}); if (G() < g) L.push(f); for (const o of w.loose) if (o.pic === 'v4girder' && o.vy > 0) up = Math.max(up, o.vy); }
  const d = L.slice(1, 8).map((q, i) => q - L[i]); say(n0 === 48 && L.length === 8 && d.every(q => q === 7) && up > 0, '場面 4 の橋げた：板 ' + n0 + ' 枚、外れる間 ' + d.join('・') + ' f（原作 7）'); }
{ const w = play('v:13', { enter: false }), s = w.st; w.ghost = 1; const fr = new Set(); let n = 0, max = 0; const seen = new Set(); for (let f = 0; f < 700; f++) { at(w, s.mx(w.m.x) + 2.5, 150); frame(w, {}); for (const e of w.deco) if (e.pic === 'v13fire') fr.add(e.fr); max = Math.max(max, w.deco.length); for (const o of w.loose) if (o.pic === 'v13smoke' && !seen.has(o)) { seen.add(o); n++; } }
  say(max >= 1 && fr.size === 4 && n > 20, '場面 13 の火：' + max + ' 個まで、コマ ' + fr.size + '、煙 ' + n + ' 個'); }
{ const w = play('l:8c', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); const a = s.far; at(w, 1100, 1400); for (let f = 0; f < 200; f++) { at(w, 1100, 1400); frame(w, {}); } say(!a && s.far === 'dark' && !!s.d.far.dark, '8c の遠景：始めは ' + (a || 'main') + '、一騎打ちの手前で ' + s.far); }
// 打ち出しの煙（検証 471.1。試作 515）：ヴァルケンの打ち出し（ステージ1・2、場面 7・12）で、押されている間だけ毎 f 1 つ、20 f で消える。レイノスのシャトルからは出ない
for (const [id, want] of [['v:0', 1], ['v:1', 1], ['v:7', 1], ['v:12', 1], ['l:3', 0]]) { const w = play(id), seen = new Map(); let push = 0; w.ghost = 1;
  for (let f = 0; f < 900 && w.enter; f++) { const q = w.enter; if (q.E.push && !q.ride && !q.off) push++; frame(w, {}); for (const o of w.loose) if (o.pic === 'vlaunch') seen.set(o, (seen.get(o) || 0) + 1); }
  const L = [...seen.values()], k = w.enter && w.enter.k || 1; say(want ? L.length > 20 && L.length <= push + 1 && Math.max(...L) <= 21 : !L.length, '打ち出しの煙 ' + id + '：押される ' + push + ' f に ' + L.length + ' 個、1 つの長さ ' + (L.length ? Math.max(...L) : 0) + ' f'); }
