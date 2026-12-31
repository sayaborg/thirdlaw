// レイノス：開発版の面を開き、式を実行し、f だけ進めて撮る。使い方：node lyshot.js 出す画像 面 '式（w と s が使える）' f [f ごとの式]
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), [out, id, js, n, each = ''] = process.argv.slice(2);
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } }); p.on('pageerror', e => console.log('誤り', e.message));
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); for (let i = 0; i < 6 && (TL_TEST.menu() || TL_TEST.mstate().reading); i++) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); TL_TEST.god(1); });
  console.log(await p.evaluate(([id, js, n, each]) => { TL_TEST.go(id); __step(2); const run = c => { const w = TL_TEST.w(), s = w.st; return eval(c); }; const r = run(js); for (let i = 0; i < n; i++) { if (each) run(each); __step(1); } return r; }, [id, js, +n, each]));
  await p.locator('#cv').screenshot({ path: out }); await b.close(); })();
