// lyside.py の開発版の側：同じ操作で進め、同じ画面の送りの所で撮る。先に python3 tools/build.py
//  使い方：node lyside_proto.js 出す所 名前,面,送りの始め,送りの間 px（0 は f ごと）,枚数,f の限り[,fire=0] …
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } }); p.on('pageerror', e => console.log('誤り', e.message));
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); for (let i = 0; i < 6 && (TL_TEST.menu() || TL_TEST.mstate().reading); i++) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); TL_TEST.god(1); });
  for (const a of process.argv.slice(3)) { const [nm, id, base, gap, n, lim, ...o] = a.split(','); await p.evaluate(i => TL_TEST.go(i), id);
    for (let k = 0, f = 0; k < +n && f < +lim;) {
      const r = await p.evaluate(([base, gap, k, f, lim, every, fire]) => { const K = TL_TEST.keys;
        for (; f < lim; f++) { const s = TL_TEST.w().st; if (gap ? s.camL >= base + gap * k : f >= every * (k + 1)) { return [f, 1, Math.round(s.camL), Math.round(s.camT), Math.round(s.mx(TL_TEST.w().m.x)), Math.round(s.my(TL_TEST.w().m.y))]; }
          K.KeyD = true; if (f % 90 === 0) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); if (f % 90 === 25) dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' })); TL_TEST.fire(fire && f % 8 < 4); __step(1); }
        return [f, 0]; }, [+base, +gap, k, f, +lim, Math.floor(+lim / +n), !o.includes('fire=0')]);
      f = r[0]; if (!r[1]) { console.log(nm, k, '着かず'); break; }
      await p.locator('#cv').screenshot({ path: `${out}/${nm}_${String(k).padStart(2, '0')}_proto.png` }); console.log(nm, k, 'f', f, '送り', r[2], r[3], '自機', r[4], r[5]); k++; } }
  await b.close(); })();
