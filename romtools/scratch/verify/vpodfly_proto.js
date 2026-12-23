// 試作：ヴァルケン場面 7 の終わり、噴射器が飛んで来る所の画面を撮る（検証 464 章）。先に python3 tools/build.py。使い方：node vpodfly_proto.js 出す所 自機の画面の横 数え…（画面は /tmp にだけ置く）
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), [out, X, ...at] = process.argv.slice(2);
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); TL_TEST.god(1); TL_TEST.go('v:7'); __step(2); });
  await p.evaluate(X => { window.__run = n => { for (let i = 0; i < 2500; i++) { const w = TL_TEST.w(), s = w.st, m = w.m, q = s.silo; s.lim[1] = s.W; if (q && q.next >= n) return;
    if (!q || q.next == null || q.next < -60) { const x = s.X(!q ? 7300 : s.camL + X), y = s.Y(590), dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; } __step(1); } }; }, +X);
  for (const n of at.map(Number)) { await p.evaluate(n => __run(n), n); await p.locator('#cv').screenshot({ path: `${out}/pod_${X}_${n}.png` });
    console.log(n, await p.evaluate(() => { const w = TL_TEST.w(), s = w.st, q = s.silo; return JSON.stringify({ stage: w.stage, next: q && q.next, me: [w.m.x, w.m.y].map((v, i) => Math.round(i ? s.my(v) - s.camT : s.mx(v) - s.camL)), camT: Math.round(s.camT || 0), pack: w.m.pack }); })); }
  await b.close(); })();
