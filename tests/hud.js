// 表示の言葉（検証 412 章。試作 450）：弾の残りと、自機への知らせ
const S = require('../src/sim.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + t); };
S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]); S.setEnemies([]);
const world = (g, wv) => { const w = S.newWorld(S.PSETS.player); S.setGame(w, g); w.m.wv = wv; S.fullHp(w, 100); return w; };
const run = (w, f, fire) => { for (let i = 0; i < f * 4; i++) S.step(w, { mx: 0, my: 0, aimX: w.m.x + 10, aimY: w.m.y, fire: !!fire }, 1 / 240); };
// レイノス2：銃は撃つと弾倉が減り、尽きると予備が 1 つ減って込め直しと出る
{ const w = world('l2', S.l2Arms(['MG-120', 'MSL.45-A', 'S-COBRA'])), hud = () => S.KITS.l2.hud(w.m, w.m.wv), q = S.L2WPN['MG-120']; const h0 = hud(); say(h0.includes(' 弾 ' + q.mag + '/' + q.mag + ' 予備 ' + q.res) && !h0.includes('込め直し'), '始め：' + h0);
  let t = 0; while (!hud().includes('込め直し') && t < 600) { run(w, 1, 1); t++; } say(t < 600 && hud().includes(' 予備 ' + (q.res - 1)), t + ' f 撃つ：' + hud());
  run(w, q.rel + 2, 0); say(!hud().includes('込め直し'), '待つと消える：' + hud());
  S.nextArm(w.m); say(hud().includes(' 弾 12/12') && !hud().includes('予備'), '予備の無い武器：' + hud()); S.nextArm(w.m); say(hud().includes('使えない'), '砲の無い機体の S-COBRA：' + hud()); }
// レイノス：込め直せる銃だけ、尽きると込め直しと出る
{ const w = world('l', S.leynosArms([1, 3])), hud = () => S.KITS.l.hud(w.m, w.m.wv); say(hud().includes(' 弾 20/20'), '始め：' + hud()); let t = 0; while (!hud().includes('込め直し') && t < 600) { run(w, 1, 1); t++; } say(t < 600, t + ' f 撃つ：' + hud()); }
// 耐久が少ない知らせ：原作の値の境（ヴァルケン 64/256、レイノス 7/16、レイノス2 12/64）
for (const [g, n, d] of [['v', 64, 256], ['l', 7, 16], ['l2', 12, 64]]) { const w = world(g, null), at = k => { w.m.hp = w.m.hpMax * k / d; return S.alertsOf(w).join('・'); }, a = at(n), b = at(n + 1); say(a === '耐久が少ない' && b === '', g + '：' + n + '/' + d + ' で「' + a + '」、' + (n + 1) + '/' + d + ' で「' + b + '」'); }
{ const w = world('l2', null); w.enemies.push({ hp: 1, alert: 1 }); w.m.hot = 1; say(S.alertsOf(w).join('・') === '噴射が過熱・誘導弾が来る', '過熱と誘導弾：' + S.alertsOf(w).join('・')); }
process.exit(bad ? 1 : 0);
