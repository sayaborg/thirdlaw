// ヴァルケンの画面の端でやられる決まり（検証 371.2。設計の見直し 82）：横 8 px 未満・縦 243 px 以上で耐久が 0、わけの文が出る。どの面も同じ。レイノス・レイノス2 には無い。横 16・240 で止まる決まりも見る。node tests/off_screen.js [面 …]
const { play, frame, put, GM } = require('./world.js'), S = require('../src/sim.js'), PX = S.PXM;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const place = (w, x, y) => put(w, (w.st.camL + x - (w.st.X0 || 0)) * PX, (w.st.H - w.st.camT - y) * PX);
const sts = Object.keys(GM.STAGES).filter(n => n[0] === 'v' && GM.STAGES[n].has);
const go = (n, x, y, ghost) => { const w = play(n); w.ghost = 0; frame(w, {}); place(w, x, y); w.ghost = ghost; GM.offScreen(w); return [w.m.hp > 0, GM.STAGES[n].lost(w) || '']; };
for (const n of sts) { const a = go(n, 5, 100), b = go(n, 120, 250), c = go(n, 5, 100, 1), d = play(n); for (let i = 0; i < 60; i++) frame(d, {});
  say(!a[0] && !b[0] && a[1] === '画面の外に出た' && b[1] === a[1] && c[0] && d.m.hp > 0, n + '：左の外 ' + a[0] + '、下の外 ' + b[0] + '、無敵 ' + c[0] + '、始まって 1 秒は無事 ' + (d.m.hp > 0)); }
say(!S.GAME_U.l.die && !S.GAME_U.l2.die, 'レイノス・レイノス2 には無い（原作の決まりはヴァルケンの処理 $82:8D81）');
// 始まりの動き（表 ENTER）の間に、画面の端でやられない
for (const n of sts) { const w = play(n); for (let i = 0; i < 240; i++) frame(w, {}); if (GM.STAGES[n].lost(w) === '画面の外に出た') say(false, n + '：始まりの動きで画面の外に出た'); }
// 端で止まる壁（w.sides）は自機の体だけに当たる：左へ押し続けても横 8 に届かず、右へ撃った弾は画面の外（256 px より先）まで飛ぶ
for (const n of ['v:2', 'v:7']) { const w = play(n), s = w.st, m = w.m; let lo = 1e9; for (let f = 0; f < 1100; f++) { m.hp = m.hpMax; w.enemies = []; w.shots = []; frame(w, { mx: -1 }); if (f > 100) lo = Math.min(lo, m.x / PX + (s.X0 || 0) - s.camL); } say(lo > 12 && lo < 20, n + '：左へ歩き続けて、いちばん左は横 ' + lo.toFixed(1) + '（原作は 16 で止まる）'); }
{ const w = play('v:8'), s = w.st; let hi = 0; for (let f = 0; f < 300; f++) { w.m.hp = w.m.hpMax; frame(w, { fire: true, ax: 1, ay: 0 }); for (const b of w.shots) hi = Math.max(hi, b.x / PX + (s.X0 || 0) - s.camL); } say(hi > 256, 'v:8：右へ撃った弾は横 ' + hi.toFixed(0) + ' まで飛ぶ'); }
// 勝手に進む画面（場面 9・16）で自機を押す壁（s.pushX。見直し 83）も同じ：自機は壁に押されて進み、左へ撃った弾は壁を通って画面の外まで飛ぶ
for (const n of ['v:9', 'v:16']) { const w = play(n), s = w.st, m = w.m; let lo = 1e9, sh = 1e9, k = 0; for (let f = 0; f < 1200; f++) { m.hp = m.hpMax; frame(w, { fire: f % 40 < 20, aimX: m.x - 30, aimY: m.y }); if (!s.auto) continue; k++; lo = Math.min(lo, m.x / PX - s.camL); for (const b of w.shots) if (b.own) sh = Math.min(sh, b.x / PX - s.camL); } say(k > 600 && lo > 100 && sh < 0, n + '：画面が進む間、自機のいちばん左は横 ' + lo.toFixed(1) + '、左へ撃った弾は横 ' + sh.toFixed(0) + ' まで飛ぶ'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
