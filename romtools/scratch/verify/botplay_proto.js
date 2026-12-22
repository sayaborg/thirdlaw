// 試作：どの面も、画面の入力だけ（位置・配置・印は書きかえない。耐久は毎 f、弾は尽きた時に満タンへ戻す）で、始めから終わりの条件まで届くかを見る自動の遊び手（検証 384 章）。
// 遊び手：地図の地形を 8 px のますで見て、行き先からの道のりを幅優先で全部のますに付け、近づくますへ向かう（通れる幅は 56×56 px。それで着けない所は 24×40、8×24 px の順）。見えている敵のうちいちばん近い物をねらって撃つ。
//  行き先 GOAL：地図の px の点の並び（順に着けば次へ）。無い面は右の端。'foe' は、生きている敵のいちばん近い物のそば。
// 出す物：終わった f とわけ、最後に居た所、いちばん右、置き場の表 s.todo のうち出なかった物の種類と数。
// 使い方：node romtools/scratch/verify/botplay_proto.js 面 [f 数 12000] [乱数の種 1] [trace＝道の点を 300 f ごとに出す]
const A = require('../../../src/sim.js'), { play, frame, GM } = require('../../../tests/world.js');
const id = process.argv[2], N = +process.argv[3] || 12000, trace = process.argv.includes('trace'); let seed = +process.argv[4] || 1; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const DOOR = s => { const e = s.f >= 14100 && s.ships.find(q => q.hp > 0); return e ? [s.mx(e.x) + 93, s.my(e.y) + 4] : 'foe'; };   // レイノス 3：終わりの前に艦の入口へ戻る
const GOAL = { 'l:3': [DOOR], 'v:3': [[2010, 2850]], 'l2:5': ['right', [120, 700]], 'v:2': [[1740, 832]], 'l:2': [[4811, 0]], 'l:4b': [[2440, 640]], 'l:4c': [[256, 3560], 'foe'], 'l:5': [[790, 500]], 'l:6b': [[4176, 480]], 'l:6c': [[2050, 1100], 'foe'], 'l:8c': [[2380, 1379], 'foe'], 'v:4': ['foe'], 'v:6': ['foe'], 'v:8': ['foe'], 'v:11': ['foe'], 'v:14': ['foe'], 'v:17': ['foe'], 'l:7b': ['foe'], 'l:8b': ['foe'] };
const LOW = id === 'v:1' ? 208 : 1e9, LOWX = 10200;   // ステージ2：横 LOWX までは画面が横にだけ勝手に進み、これより下は画面の外（やられる）
const w = play(id), s = w.st, m = w.m, PX = A.gameUnits(id.split(':')[0]).px, C = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let grid = new Map(), gi = 0, path = null, stuck = 0, bx = 0, by = 0, wild = null, maxX = -1e9, f = 0, end = '', hunt = false, hEnd = 900, px0 = -1e9, py0 = 0, pj = false, why = ''; let refill = 0, tgt = null, tHp = 0, tAt = 0; const n0 = Array.isArray(m.wv && m.wv.n) ? m.wv.n.slice() : null, goals = GOAL[id] || ['right'], solid = (cx, cy) => { const k = cx * 65536 + cy; let v = grid.get(k); if (v === undefined) grid.set(k, v = cy * C >= LOW && mx() < LOWX || !!A.solidAt(s.X(cx * C + 4), s.Y(cy * C + 4))); return v; };
const mx = () => s.mx ? s.mx(m.x) : m.x / PX, my = () => s.my ? s.my(m.y) : -m.y / PX, feetY = () => s.my(Math.min(m.feet[0].y, m.feet[1].y));
const W8 = Math.ceil((s.W || 6000) / C), H8 = Math.ceil((s.H || 1000) / C) + 4; let field = null, fkey = '', fat = -1e9;
const free = (cx, cy, a, b) => { for (let i = -a; i <= a; i++) for (let j = -b; j <= b; j++) if (solid(cx + i, cy + j)) return false; return true; };
// 行き先からの道のりの表（行き先が動くか、900 f たつと作り直す：壊れる壁・開く扉のため）
function build(g, a, b) { const D = new Int32Array(W8 * H8).fill(-1), Q = [], add = (x, y, d) => { if (x < 1 || y < 1 || x >= W8 - 1 || y >= H8 - 1 || D[y * W8 + x] >= 0 || !free(x, y, a, b)) return; D[y * W8 + x] = d; Q.push(y * W8 + x); };
  if (g === 'right') { for (let x = W8 - 2; x > W8 - 40 && !Q.length; x--) for (let y = 1; y < H8 - 1; y++) add(x, y, 0); } else for (let r = 0; r < 12 && !Q.length; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) add(Math.floor(g[0] / C) + i, Math.floor(g[1] / C) + j, 0);
  for (let h = 0; h < Q.length; h++) { const q = Q[h], x = q % W8, y = (q - x) / W8, d = D[q] + 1; add(x + 1, y, d); add(x - 1, y, d); add(x, y - 1, d); add(x, y + 1, d); } return D; }
let reach = true; function plan(g) { const key = g === 'right' ? g : g.map(v => Math.round(v / 48)).join(); if (key !== fkey && f - fat > 60 || f - fat > 900) { grid = new Map(); field = [build(g, 3, 3), build(g, 1, 2), build(g, 0, 1)]; if (s.dyn && s.dyn.length && s.stat) { const g0 = grid; grid = new Map(); A.setSolids(s.stat); field.push(build(g, 1, 2)); s.put(); grid = g0; } /* 最後は、壊せる物・動く床が無い時の道 */ fkey = key; fat = f; }
  const x0 = Math.floor(mx() / C), y0 = Math.floor(my() / C); reach = false;
  for (const D of field) { let q = -1, bd = 1e9; for (let r = 0; r <= 3 && q < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const x = x0 + i, y = y0 + j; if (x < 0 || y < 0 || x >= W8 || y >= H8) continue; const d = D[y * W8 + x]; if (d >= 0 && d + Math.abs(i) + Math.abs(j) < bd) { bd = d + Math.abs(i) + Math.abs(j); q = y * W8 + x; } }
    if (q < 0) continue; reach = true; const P = []; for (let k = 0; k < 40 && q >= 0; k++) { const x = q % W8, y = (q - x) / W8; P.push([x * C + 4, y * C + 4]); if (D[q] === 0) break; q = [q + 1, q - 1, q - W8, q + W8].find(z => D[z] >= 0 && D[z] === D[q] - 1) ?? -1; } return P; }
  return near(g === 'right' ? [W8 * C, my()] : g); }
// 行き先まで道が無い時（壊せる壁・閉じた扉の手前）：自機から行ける所のうち、行き先にいちばん近い所へ
function near(g) { const c = LOW < 1e9 && mx() < LOWX ? [[4, 4], [3, 3], [1, 2]] : [[1, 2]]; let P; for (const [a, b] of c) { P = near1(g, a, b); if (P.length > 25) break; } return P; }   // 勝手に進む画面では、広く空いた道から選ぶ
function near1([gx, gy], ca, cb) { const x0 = Math.floor(mx() / C), y0 = Math.floor(my() / C), R = 56, W = 2 * R + 1, from = new Int32Array(W * W).fill(-2), Q = [R * W + R]; from[Q[0]] = -1; let best = Q[0], bd = 1e18;
  for (let h = 0; h < Q.length; h++) { const q = Q[h], i = q % W, j = (q - i) / W, X = x0 + i - R, Y = y0 + j - R, d = Math.hypot(X * C - gx, Y * C - gy) + h * 0.002; if (d < bd) { bd = d; best = q; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= W) continue; const k = v * W + u; if (from[k] !== -2 || X + a < 1 || X + a >= W8 - 1 || !free(X + a, Y + b, ca, cb)) continue; from[k] = q; Q.push(k); } }
  const P = []; for (let q = best; q >= 0; q = from[q]) { const i = q % W; P.push([(x0 + i - R) * C + 4, (y0 + (q - i) / W - R) * C + 4]); } return P.reverse(); }
for (; f < N && !end; f++) { m.hp = m.hpMax; const X = mx(), Y = my(), G = !!A.getG(); maxX = Math.max(maxX, X);
  const foes = w.enemies.filter(e => e.hp > 0 && !e.ally && !e.inv && isFinite(e.x)), dist = e => Math.hypot(e.x - m.x, e.y - m.y); foes.sort((a, b) => dist(a) - dist(b) + 1e3 * ((a.type === 'msl') - (b.type === 'msl')));   // 追う弾は後回し
  let g = goals[Math.min(gi, goals.length - 1)]; if (typeof g === 'function') g = g(s); if (g === 'foe') g = foes[0] ? [s.mx(foes[0].x) - 90 * Math.sign(foes[0].x - m.x || 1), s.my(foes[0].y)] : 'right'; else if (g === 'right' && gi < goals.length - 1) { if (X > s.W - 160 && !foes.length) gi++; } else if (g !== 'right' && Math.hypot(g[0] - X, g[1] - Y) < 40 && gi < goals.length - 1) gi++;
  // 右へ 900 f 進めない時は、3600 f の間、敵を倒しに行く（倒さないと先が開かない所）
  if (f >= hEnd) { hunt = !hunt && (g === 'right' ? X - px0 < 40 : goals.length && goals[0] !== 'foe' && Math.hypot(X - px0, Y - py0) < 200); px0 = X; py0 = Y; hEnd = f + (hunt ? 3600 : 900); } const prey = foes.find(e => dist(e) < 500 * PX && s.mx(e.x) > maxX - 500); if (hunt && prey) g = [s.mx(prey.x) - 70 * Math.sign(prey.x - m.x || 1), s.my(prey.y)];
  if (f % 15 === 0 || !path) path = plan(g);
  if (f % 217 === 0) { if (Math.hypot(X - bx, Y - by) < 24) stuck++; else stuck = 0; bx = X; by = Y; if (stuck >= 5 && !wild) wild = { t: 90 + rnd() * 150 | 0, mx: rnd() < 0.5 ? -1 : 1, up: rnd() < 0.7 }; }
  const P = path[Math.min(path.length - 1, 6)] || [X, Y], dy = P[1] - Y; let dx = P[0] - X, i;
  if (wild) { i = { mx: wild.mx, my: wild.up ? 1 : -1, jump: wild.up }; if (--wild.t <= 0) wild = null; }
  else if (!G && path.length < 24 && reach && typeof goals[0] === 'function') { const v = 40 / 60 / PX, ex = P[0] - X - m.vx * v, ey = P[1] - Y + m.vy * v; i = { mx: Math.abs(ex) > 4 ? Math.sign(ex) : 0, my: Math.abs(ey) > 3 ? -Math.sign(ey) : 0 }; }   // 入口へぴったり止まる時は、行きすぎる分を先に引く
  else if (!G && LOW < 1e9 && X < LOWX) { const Q = path[Math.min(path.length - 1, 14)] || P, v = 30 / 60 / PX, ex = Q[0] - X, ey = Q[1] - Y + m.vy * v; i = { mx: X - s.camL > 170 ? -1 : ex > 6 || X - s.camL < 90 ? 1 : 0, my: Math.abs(ey) > 6 ? -Math.sign(ey) : 0 }; }   // 勝手に進む画面：先を見て、縦の行きすぎを引き、画面の中ほどに居る
  else if (!G) i = { mx: Math.abs(dx) > 6 ? Math.sign(dx) : 0, my: Math.abs(dy) > 6 ? -Math.sign(dy) : 0 };
  else { const ground = m.feet.some(q => q.st !== 'AIR'), far = path[Math.min(path.length - 1, 14)] || P, up = Math.min(dy, far[1] - Y) < -12; const wall = Math.abs(dx) > 6 && Math.abs(m.vx) < 0.5 && f % 90 < 45;
    const tall = path[Math.min(path.length - 1, 30)][1] - Y < -110 && Math.abs(far[0] - X) < 40;   // 高い所へまっすぐ上がる時は、止まってから跳ぶ
    if (tall) { let l = 0, r = 0; const cx = Math.floor(X / C), cy = Math.floor(Y / C); while (l < 12 && !solid(cx - l - 1, cy)) l++; while (r < 12 && !solid(cx + r + 1, cy)) r++; dx = l + r < 22 ? (r - l) * C / 2 : dx; }   // せまい縦の穴ではまん中へ
    i = { mx: Math.abs(dx) > 6 ? Math.sign(dx) : 0, jump: (up || wall) && !(tall && ground && Math.abs(m.vx) > 2) && (ground ? m.fuel > 0.9 || !m.fuel : true) }; if (tall && ground && Math.abs(m.vx) > 2) i.mx = 0; if (dy > 24 && ground && Math.abs(dx) < 12) Object.assign(i, { crouch: true, jump: f % 60 < 10 }); }
  if (G && i.mx && !i.jump && !wild && path.length > 34 && path.slice(0, 34).every(q => Math.abs(q[1] - path[0][1]) < 12)) i.dash = true;   // 平らな長い道はローラーで（ステージ3 の下の通路は、歩きでは大きいミサイルに押し戻される）
  if (!G && i.jump === undefined) i.jump = false; if (G && i.jump && pj && m.feet.some(q => q.st !== 'AIR') && f % 40 === 0) i.jump = false;   // 着いたあとは押し直す
  i.jumpPressed = !!i.jump && !pj; pj = !!i.jump;
  if (tgt && tgt.hp > 0 && (tgt.hp < tHp || f - tAt > 600)) { if (tgt.hp >= tHp) tgt.dull = f + 1800; tgt = null; }   // 600 f ねらって減らない相手は、しばらく後回し
  const t = foes.find(e => !(e.dull > f) && Math.abs(s.mx(e.x) - X) < 200 && Math.abs(s.my(e.y) - Y) < 160); if (t !== tgt || !tgt) { if (t && t !== tgt) { tAt = f; tHp = t.hp; } tgt = t; } i.aimX = t ? t.x : m.x + (i.mx || m.facing) * 30; i.aimY = t ? t.y : m.y; i.fire = !!t && f % 8 < 5;
  if (f % 60 === 0 && m.wv) { const a = m.wv; for (const k in a.ws || {}) if (!a.ws[k].mag && !a.ws[k].res && A.L2WPN[k]) { a.ws[k].mag = A.L2WPN[k].mag; a.ws[k].res = A.L2WPN[k].res; if (/^MG/.test(k)) refill++; } if (n0) a.n = n0.slice(); }
  { const a = m.wv, q = a && a.ws && a.ws[a.slots[a.use]]; if (a && a.kit && (a.ws && f % 900 === 899 || q && !q.mag && !q.res && f % 60 === 0)) A.nextArm(m); }   // 弾が切れたら（と 900 f ごとに）、画面の持ちかえの釦と同じに次の武器へ
  frame(w, i); if (trace && f % 300 === 0) console.log(f, X | 0, Y | 0, '→', g === 'right' ? g : g.map(v => v | 0).join(), reach ? '' : '道なし', 'cam', s.camL | 0, s.camT | 0, '敵', foes.length, foes.slice(0, 3).map(e => (e.h || e.type) + '@' + (s.mx(e.x) | 0) + ',' + (s.my(e.y) | 0) + ':' + Math.round(e.hp)).join(' '), wild ? '暴' : '', s.msg || '');
  if (s.lost) end = '失敗：' + s.lost; else if (s.clear) end = 'クリア'; else if (GM.STAGES[id].go(w) != null) end = '次へ ' + GM.STAGES[id].go(w) + (s.result ? '（' + s.result + '）' : ''); else if (s.ending) end = '結末 ' + s.ending; }
const rest = {}; for (const o of s.todo || []) if (!o.done) { const k = o.k != null ? (+o.k).toString(16) : o.o ? o.o[7] : o.kind || o.t || '?'; rest[k] = (rest[k] || 0) + 1; }
console.log(id, '種', process.argv[4] || 1, '｜', end || '終わらない', 'f', f, '｜最後', mx() | 0, my() | 0, '右の端まで', maxX | 0, '/', s.W | 0, refill ? '｜MG の弾を戻した回数 ' + refill : '', '｜出ていない置き場', JSON.stringify(rest));
