// ヴァルケンの画面の端でやられる決まり（検証 371.2。設計の見直し 82）：横 8 px 未満・縦 243 px 以上で耐久が 0、わけの文が出る。どの面も同じ。レイノス・レイノス2 には無い。横 16・240 で止まる決まりも見る。node tests/off_screen.js [面 …]
const { play, frame, GM } = require('./world.js'), S = require('../src/sim.js'), PX = S.PXM;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const put = (w, x, y) => { const s = w.st, m = w.m, dx = (s.camL + x - (s.X0 || 0)) * PX - m.x, dy = (s.H - s.camT - y) * PX - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } };
const sts = Object.keys(GM.STAGES).filter(n => n[0] === 'v' && GM.STAGES[n].has);
const go = (n, x, y, ghost) => { const w = play(n); w.ghost = 0; frame(w, {}); put(w, x, y); w.ghost = ghost; GM.offScreen(w); return [w.m.hp > 0, GM.STAGES[n].lost(w) || '']; };
for (const n of sts) { const a = go(n, 5, 100), b = go(n, 120, 250), c = go(n, 5, 100, 1), d = play(n); for (let i = 0; i < 60; i++) frame(d, {});
  say(!a[0] && !b[0] && a[1] === '画面の外に出た' && b[1] === a[1] && c[0] && d.m.hp > 0, n + '：左の外 ' + a[0] + '、下の外 ' + b[0] + '、無敵 ' + c[0] + '、始まって 1 秒は無事 ' + (d.m.hp > 0)); }
say(!S.GAME_U.l.die && !S.GAME_U.l2.die, 'レイノス・レイノス2 には無い（原作の決まりはヴァルケンの処理 $82:8D81）');
// 始まりの動き（表 ENTER）の間に、画面の端でやられない
for (const n of sts) { const w = play(n); for (let i = 0; i < 240; i++) frame(w, {}); if (GM.STAGES[n].lost(w) === '画面の外に出た') say(false, n + '：始まりの動きで画面の外に出た'); }
// 端で止まる壁（w.sides）は自機の体だけに当たる：左へ押し続けても横 8 に届かず、右へ撃った弾は画面の外（256 px より先）まで飛ぶ
for (const n of ['v:2', 'v:7']) { const w = play(n), s = w.st, m = w.m; let lo = 1e9; for (let f = 0; f < 1100; f++) { m.hp = m.hpMax; w.enemies = []; w.shots = []; frame(w, { mx: -1 }); if (f > 100) lo = Math.min(lo, m.x / PX + (s.X0 || 0) - s.camL); } say(lo > 12 && lo < 20, n + '：左へ歩き続けて、いちばん左は横 ' + lo.toFixed(1) + '（原作は 16 で止まる）'); }
{ const w = play('v:8'), s = w.st; let hi = 0; for (let f = 0; f < 300; f++) { w.m.hp = w.m.hpMax; frame(w, { fire: true, ax: 1, ay: 0 }); for (const b of w.shots) hi = Math.max(hi, b.x / PX + (s.X0 || 0) - s.camL); } say(hi > 256, 'v:8：右へ撃った弾は横 ' + hi.toFixed(0) + ' まで飛ぶ'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
