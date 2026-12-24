// ヴァルケンの画面の端でやられる決まり（検証 371.2。設計の見直し 82）：横 8 px 未満・縦 243 px 以上で耐久が 0、わけの文が出る。どの面も同じ。レイノス・レイノス2 には無い。横 16・240 で止まる決まりも見る。node tests/off_screen.js [面 …]
const { play, frame, put, GM } = require('./world.js'), S = require('../src/sim.js'), PX = S.PXM;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const place = (w, x, y) => put(w, (w.st.camL + x - w.st.X0) * PX, (w.st.H - w.st.camT - y) * PX);
const sts = Object.keys(GM.STAGES).filter(n => n[0] === 'v' && GM.STAGES[n].has);
// 端でやられるのは操作が効く間だけ（$82:8D81 は、ふだんの操作の処理 $82:8C31・$82:8C86 から呼ばれる。検証 350.5）なので、着いた所から始めて置く
const go = (n, x, y, ghost) => { const w = play(n, { enter: false }); w.ghost = 0; frame(w, {}); place(w, x, y); w.ghost = ghost; GM.offScreen(w); return [w.m.hp > 0, GM.STAGES[n].lost(w) || '']; };
for (const n of sts) { const a = go(n, 5, 100), b = go(n, 120, 250), c = go(n, 5, 100, 1), d = play(n); for (let i = 0; i < 60; i++) frame(d, {});
  say(!a[0] && !b[0] && a[1] === '画面の外に出た' && b[1] === a[1] && c[0] && d.m.hp > 0, n + '：左の外 ' + a[0] + '、下の外 ' + b[0] + '、無敵 ' + c[0] + '、始まって 1 秒は無事 ' + (d.m.hp > 0)); }
say(!S.GAME_U.l.die && !S.GAME_U.l2.die, 'レイノス・レイノス2 には無い（原作の決まりはヴァルケンの処理 $82:8D81）');
// 始まりの動き（表 ENTER）の間に、画面の端でやられない
for (const n of sts) { const w = play(n); for (let i = 0; i < 240; i++) frame(w, {}); if (GM.STAGES[n].lost(w) === '画面の外に出た') say(false, n + '：始まりの動きで画面の外に出た'); }
// 端で止まる壁（w.sides）は自機の体だけに当たる：左へ押し続けても横 8 に届かず、右へ撃った弾は画面の外（256 px より先）まで飛ぶ
for (const n of ['v:2', 'v:7']) { const w = play(n), s = w.st, m = w.m; let lo = 1e9; for (let f = 0; f < 1100; f++) { m.hp = m.hpMax; w.enemies = []; w.shots = []; frame(w, { mx: -1 }); if (f > 100) lo = Math.min(lo, m.x / PX + (s.X0 || 0) - s.camL); } say(lo > 12 && lo < 20, n + '：左へ歩き続けて、いちばん左は横 ' + lo.toFixed(1) + '（原作は 16 で止まる）'); }
{ const w = play('v:8'), s = w.st; let hi = 0; for (let f = 0; f < 300; f++) { w.m.hp = w.m.hpMax; w.enemies = []; frame(w, { fire: true, ax: 1, ay: 0 }); for (const b of w.shots) hi = Math.max(hi, b.x / PX + (s.X0 || 0) - s.camL); } say(hi > 256, 'v:8：右へ撃った弾は横 ' + hi.toFixed(0) + ' まで飛ぶ'); }
// 勝手に進む画面（場面 9・16。設計の見直し 145）でも同じ：左へ撃った弾は、画面の端を通って外まで飛ぶ
for (const n of ['v:9', 'v:16']) { const w = play(n), s = w.st, m = w.m; let lo = 1e9, sh = 1e9, k = 0; for (let f = 0; f < 1200; f++) { m.hp = m.hpMax; frame(w, { fire: f % 40 < 20, aimX: m.x - 30, aimY: m.y }); if (!s.auto) continue; k++; lo = Math.min(lo, m.x / PX - s.camL); for (const b of w.shots) if (b.own) sh = Math.min(sh, b.x / PX - s.camL); } say(k > 600 && lo > 110 && sh < 0, n + '：画面が進む間、自機のいちばん左は横 ' + lo.toFixed(1) + '、左へ撃った弾は横 ' + sh.toFixed(0) + ' まで飛ぶ'); }
// レイノスの画面の横の端と、レイノス2 の限界（s.bound。見直し 85）も同じ：自機は端で止まり、弾は端を通りこす。範囲のずっと外に置かれても、はじき飛ばされずに戻る
for (const [n, x0, y0] of [['l:5', 200, 684], ['l2:1', 5060, 540]]) if (GM.STAGES[n].has) { const w = play(n, { enter: false }), s = w.st, m = w.m, P = S.gameUnits(n.split(':')[0]).px, d = x0 < 1000 ? -1 : 1, U = S.GAME_U[n.split(':')[0]], edge = () => U.stop ? s.camL + U.stop[d < 0 ? 0 : 1] : GM.range(w)[d < 0 ? 0 : 1]; put(w, x0 * P, (s.H - y0) * P + 2); let far = 0; const go = (n, o) => { for (let f = 0; f < n; f++) { m.hp = m.hpMax; w.enemies = []; frame(w, Object.assign({ aimX: m.x + d * 30, aimY: m.y }, o(f))); for (const b of w.shots) if (b.own) far = Math.max(far, d * (b.x / P - edge())); } };
  go(200, f => ({ fire: f % 30 < 15 })); go(500, () => ({ mx: d }));   /* 手前で撃ってから、撃たずに端まで歩く（撃ちながらの下り坂の歩きは tools/slope_fire.js で見る。設計の見直し 158） */
  const g = d * (m.x / P - edge()); say(Math.abs(g) < 4 && far > 8, n + '：端まで歩くと、端から ' + g.toFixed(1) + ' px で止まる。弾は端の ' + far.toFixed(0) + ' px 先まで飛ぶ'); }
if (GM.STAGES['l2:1'].has) { const w = play('l2:1', { enter: false }), s = w.st, m = w.m, L = S.L2_PX, r = GM.range(w)[1]; put(w, (r + 600) * L, (s.H - 300) * L); let v = 0; for (let f = 0; f < 900; f++) { m.hp = m.hpMax; w.enemies = []; frame(w, {}); v = Math.max(v, Math.hypot(m.vx, m.vy)); } say(m.x / L < r + 4 && m.x / L > r - 600 && v < 100, 'l2:1：範囲の外 600 px 右に置いても戻る（端から ' + (m.x / L - r).toFixed(0) + ' px、いちばん速い時 ' + v.toFixed(0) + ' m/s）'); }
// 地図の外には、だれにも当たる壁を置かない（設計の見直し 86）：無重力の面の上下で、自機は地図の中で止まり、地図の外は空いている
for (const n of ['l2:5', 'l2:7']) if (GM.STAGES[n].has) for (const d of [-1, 1]) { const w = play(n, { enter: false }), s = w.st, m = w.m, lim = GM.range(w)[d < 0 ? 2 : 3]; put(w, m.x, s.Y(lim - d * 60)); let o = -1e9;
  for (let f = 0; f < 400; f++) { m.hp = m.hpMax; w.enemies = []; if (s.act) s.act = []; frame(w, { my: -d }); o = Math.max(o, d * (s.my(m.y) - lim)); }
  let solid = 0; for (let x = 8; x < s.W; x += 64) for (const y of [-30, s.H + 30]) if (S.solidAt(s.X(x), s.Y(y))) solid++;
  say(o < 0 && o > -40 && !solid, n + (d < 0 ? '：上' : '：下') + 'の端の ' + (-o).toFixed(0) + ' px 手前で止まる。地図の外の四角 ' + solid); }
// レイノス（検証 499.2。プ＋実）：どの面も、押し続けても画面の横 26〜299、重さの無い面は原作の点の縦 37〜182（原作の物体の中心 21〜166）から出ない（速く当たると、物理の 1 拍に進む分だけ行きすぎ、0.1 秒までに戻る）
// ヴァルケン（検証 525.2。プ＋実）：重さの無い面と噴射で飛ぶ面は、胴の中心で縦 40〜192 から出ない（横は、流れる地形に押されて外へ出ることがあるので、ここでは見ない）
for (const [U, ids] of [[S.GAME_U.l, Object.keys(GM.STAGES).filter(n => n.startsWith('l:'))], [S.GAME_U.v, ['v:1', 'v:2', 'v:4', 'v:5', 'v:8', 'v:17']]]) { const flies = w => w.fly || !S.getG(); for (const n of ids) if (GM.STAGES[n].has) { const X = [1e9, -1e9], Y = [1e9, -1e9]; let out = 0, run = 0;
  for (const [mx, my] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const w = play(n, { enter: false }), s = w.st, m = w.m, P = m.P; for (let f = 0; f < 500 && !w.over && !s.next; f++) { m.hp = m.hpMax; frame(w, { mx, my }); const x = s.mx(m.x) - s.camL, y = s.my(S.origY(m)) - s.camT; const off = !U.die && (x < U.stop[0] - 2 || x > U.stop[1] + 2) || (flies(w) && (y < U.floatY[0] - 2 || y > U.floatY[1] + 2)); run = off ? run + 1 : 0; out = Math.max(out, run); X[0] = Math.min(X[0], x); X[1] = Math.max(X[1], x); if (flies(w)) { Y[0] = Math.min(Y[0], y); Y[1] = Math.max(Y[1], y); } } }
  say(out <= 6, n + '：4 つの向きへ押し続けて、画面の横 ' + X.map(v => v.toFixed(0)).join('〜') + (Y[1] > 0 ? '、原作の点の縦 ' + Y.map(v => v.toFixed(0)).join('〜') : '')); } }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
