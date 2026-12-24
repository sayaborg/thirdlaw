// ヴァルケンの得点と NAPALM の手に入れ方（検証 315.1。試作 355）。原作：ステージ1 の最後の敵 140＋140、ステージ2 の最後の敵 280。得点がちょうど 280 でステージ2 へ入ると NAPALM L1（残り P 0）、560 でステージ3 へ入ると残り P 5。node tests/valken_score.js
const S = require('../src/sim.js'), GM = require('../src/game.js'), S1B = require('../src/stage1boss.js'), { play, frame, put } = require('./world.js'); let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const c = GM.carry, hit = (w, e, wd = 1e5) => { w.shots.length = 0; const b = S.enBoxes(e)[0]; w.shots.push({ x: e.x + (b[0] + b[2]) / 2, y: e.y + (b[1] + b[3]) / 2, vx: 0, vy: 0, life: 1, box: null, big: 0, own: 1, wd, p: 0, solidFrom: Infinity }); frame(w, {}); };   // 敵の箱の真ん中へ自機の弾を 1 発（画面の外の敵にも当てるので box: null）
const s1 = extra => { const w = play('v:0'); w.ghost = 1; for (const e of w.enemies) if (extra && e.pts === extra) { hit(w, e); break; }
  put(w, S1B.X(5270), S1B.Y(244)); for (let f = 0; f < 60; f++) frame(w, {}); const pts = [c.score.v]; for (let k = 0; k < 2400 && !w.st.clear; k++) { if (w.st.boss && !w.st.end) { hit(w, w.st.boss); if (pts[pts.length - 1] !== c.score.v) pts.push(c.score.v); } else frame(w, {}); } return [w, pts]; };
const s2 = () => { const w = play('v:1', { keep: true }), a = c.v, r = [a.lv[4], a.p[4], c.score.v]; return [w, r]; };
{ const [w, p] = s1(); say(w.st.clear && p.join() === '0,140,280', 'ステージ1 を最後の敵だけで終える：得点 ' + p.join(' → ') + '（原作 0 → 140 → 280）');
  const [x, r] = s2(); say(r.join() === '1,0,280', 'ステージ2 の始め：NAPALM L' + r[0] + '・残り P ' + r[1] + '（原作 L1・0）'); x.m.wv.cur = 4; S.setGame(x, 'v'); const k = GM.keep();
  x.items.push({ x: x.m.x, y: x.m.y, kind: 'P', t: 0 }); frame(x, {}); say(c.score.v === 330 && c.v.lv[4] === 1, 'NAPALM で P を取る：育たず 50 点（得点 ' + c.score.v + '）'); GM.back(k); say(c.score.v === 280 && c.v.lv[4] === 1 && c.v.kit === 'v', 'やり直し：着いた時の得点 ' + c.score.v + ' と武器へ戻る');
  c.score.v = 560; play('v:2', { keep: true }); say(c.v.p[4] === 5, 'ステージ3 へ得点 560 で入る：残り P ' + c.v.p[4] + '（原作 5）'); }
{ const [w, p] = s1(100), [, r] = s2(); say(p[0] === 100 && r[0] === 0, 'ほかの敵を 1 つ倒すと（得点 ' + p.join(' → ') + '）NAPALM は L' + r[0] + '（原作 持たない）'); }
{ const w = play('v:1'), m = w.m; w.ghost = 0; const b = c.score.v; m.hp = m.hpMax; S.setGame(w, 'v'); S.fullHp(w, 256); const get = kind => { const q = c.score.v; w.items.push({ x: m.x, y: m.y, kind, t: 0 }); frame(w, {}); return c.score.v - q; };
  const h0 = get('H'); m.hp = 200 * w.dmgJ; const h1 = get('H'), b3 = get(3), b1 = get(1), b1b = get(1); say([h0, h1, b3, b1, b1b].join() === '40,0,100,0,100', '点：満ちた時の H ' + h0 + '・200 の時の H ' + h1 + '・持っている PUNCH の箱 ' + b3 + '・LASER の箱 ' + b1 + '、2 つ目 ' + b1b + '（原作 40・0・100・0・100）'); }
{ // ステージ2 の最後の敵：4 段。耐久力がちょうど 0 になっても次の段へ進み、最後の段だけ 280 点
  const w = play('v:1'); w.ghost = 1; const st = require('../src/stage2.js'); let n = 0; st.spawnBoss(w); const B = w.st.boss;
  { for (; n < 20 && !w.st.clear; n++) hit(w, B, B.hp); say(n === 4 && c.score.v === 280, 'ステージ2 の最後の敵：' + n + ' 段で倒れ、得点 ' + c.score.v + '（原作 4 段・280）'); } }
{ // 耐久と武器の残りの持ち越し（検証 363。試作 387）：ミッションの中では残り、ミッションの始めで満ちる
  const w = play('v:2'), half = (w.m.hp *= 0.25, w.m.wv.mag = 3, GM.leave(w), play('v:3', { keep: true })), got = x => (x.m.hp / x.m.hpMax).toFixed(2) + '・' + x.m.wv.mag; const a = got(half); GM.leave(half); const b = got(play('v:5', { keep: true })), c2 = got(play('v:0'));
  say(a === '0.25・3' && b === '1.00・' + S.VWPN.mgN && S.hpN(play('v:0')) === 256, '持ち越し（耐久の割合・バルカンの残り）：場面 2→3 で ' + a + '、次のミッションで ' + b + '、ステージ1 の始めの耐久 ' + S.hpN(play('v:0')) + '（原作 256）'); }
console.log(bad ? 'NG' : 'ok');
