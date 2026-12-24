// 検証 577：試作の画面で、面のボスを出して倒し、決まった f の画面を /tmp/bp_*.jpg に写す（原作の絵が入るので外へ出さない）。
// 欄 PRE：面の始めに 1 回、EVERY：待つ間 60 f に 1 回動かす式（w・s を使う。任務の段を先へ送る時など）
// 欄 NEAR=横,縦：ボスから見たその所に自機を置き続ける
// 使い方：node bosspix_page.js 面 自機の地図の横,縦 ボスを引く式（w・s から） [倒す回数] [待つ f] [撮る f …]
const { chromium } = require('playwright'), fs = require('fs');
const [, , id, at, expr, kills = '1', wait = '60', ...F0] = process.argv, F = F0.length ? F0.map(Number) : [4, 14, 24, 36, 50, 64, 80, 100, 130, 160, 200, 240, 300, 360, 420, 500];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 200)));
  await p.goto('file:///home/user/thirdlaw/dist/thirdlaw_dev.html'); await p.waitForTimeout(800); await p.evaluate(() => document.getElementById('mClose').click());
  const r = await p.evaluate(([id, at, expr, kills, wait, pre, every, near]) => { TL_TEST.go(id); __step(30); new Function('w', 's', pre)(TL_TEST.w(), TL_TEST.w().st); const EV = new Function('w', 's', every); const get = new Function('w', 's', 'return ' + expr), PP = at === '-' ? null : at.split(';').map(q => q.split(',').map(Number)); let e, n = 0;
    const live = () => { const w = TL_TEST.w(), m = w.m; m.hp = m.hpMax; if (w.st) w.st.lost = null; return w; };
    const go = (w, x, y) => { const s = w.st, m = w.m, dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } m.vx = m.vy = 0; };
    for (; n < 14000 && !e; n++) { const w = live(); if (PP && n % 60 === 0) { const P = PP[n / 60 % PP.length]; go(w, P[0], P[1]); } if (n % 60 === 30) EV(w, w.st); __step(1); e = get(TL_TEST.w(), TL_TEST.w().st); if (e && !(e.hp > 0)) e = null; } if (!e) return 'ボスが出ない';
    window.__near = () => { if (near && e && !e.gone) { const w = TL_TEST.w(); go(w, w.st.mx(e.x) + near[0], w.st.my(e.y) + near[1]); } }; for (let k = 0; k < wait; k++) { live(); __near(); __step(1); }
    window.__e = e; for (let k = 0; k < kills; k++) { const w = live(); e = get(w, w.st) || e; e.hp = 0; try { if (id !== 'v:0' && !e.keep) felled(w, e); } catch (q) {} if (k < kills - 1) for (let j = 0; j < 150; j++) { live(); __step(1); } } return '出た f ' + n + ' ' + e.type + ' 画面 ' + Math.round(TL_TEST.w().st.mx(e.x) - TL_TEST.w().st.camL); }, [id, at, expr, +kills, +wait, process.env.PRE || '', process.env.EVERY || '', process.env.NEAR ? process.env.NEAR.split(',').map(Number) : null]);
  console.log(id, r); let f = 0; const nm = '/tmp/bp_' + id.replace(':', '') + '_';
  for (const t of F) { const u = await p.evaluate(n => { for (let i = 0; i < n; i++) { const w = TL_TEST.w(); w.m.hp = w.m.hpMax; if (w.st) w.st.lost = null; __near(); __step(1); } return document.getElementById('cv').toDataURL('image/jpeg', 0.85); }, t - f); f = t; fs.writeFileSync(nm + t + '.jpg', Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); })();
