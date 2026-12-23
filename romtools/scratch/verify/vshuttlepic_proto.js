// 試作：ヴァルケン場面 8 の始まりから、決まった f の画面を撮る（検証 462 章。実機の画面と並べる）。先に python3 tools/build.py。画面は /tmp にだけ置く。使い方：node vshuttlepic_proto.js 出す所 f…
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); TL_TEST.god(1); TL_TEST.go('v:8'); }); let at = 0;
  for (const f of process.argv.slice(3).map(Number)) { await p.evaluate(n => __step(n), f - at); at = f; await p.locator('#cv').screenshot({ path: `${out}/pr_8_${f}.png` });
    console.log(f, await p.evaluate(() => { const w = TL_TEST.w(), s = w.st, m = w.m, sh = w.enemies.find(e => /v8core|v8ship/.test(e.type)) || {}; return JSON.stringify({ me: [Math.round(s.mx(m.x) - s.camL), Math.round(s.my(m.y) - s.camT)], cam: [Math.round(s.camL), Math.round(s.camT)], pack: m.pack, en: w.enemies.slice(0, 6).map(e => [e.type, Math.round(s.mx(e.x) - s.camL), Math.round(s.my(e.y) - s.camT)]) }); })); }
  await b.close(); })();
