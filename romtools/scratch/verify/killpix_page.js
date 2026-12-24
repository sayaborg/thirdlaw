// 検証 574：試作の画面で、面ごとに出た敵を種類ごとに 1 つ倒し、決まった f の画面を /tmp/kp_*.png に写す（原作の絵が入るので /tmp の外へ出さない）。 node killpix_page.js 'l:1' 'l2:4' …
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file:///home/user/thirdlaw/dist/thirdlaw_dev.html'); await p.waitForTimeout(800); await p.evaluate(() => document.getElementById('mClose').click());
  const F = [2, 8, 14, 20, 28, 36, 48, 64, 84, 110];
  for (const id of process.argv.slice(2)) { const done = []; await p.evaluate(id => { TL_TEST.go(id); __step(5); }, id);
    for (let n = 0; n < 10; n++) {
      const r = await p.evaluate(done => { const w0 = TL_TEST.w; for (let k = 0; k < 900; k++) { const w = w0(), s = w.st, m = w.m; m.hp = 1e9; if (m.hpMax) m.hp = m.hpMax; TL_TEST.keys.d = k % 300 < 200; __step(2); if (!s || !s.mx) return null;
          const all = w.enemies.concat(s.act || []); for (const e of all) { if (!(e.hp > 0) || e.ally || typeof e.x !== 'number') continue; const key = e.type + ':' + (e.h || e.pset || e.art || e.k7 || ''); const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT; if (done.includes(key) || x < 40 || x > (s.vw || 256) - 40 || y < 10 || y > (s.vh || 224) - 10) continue; e.hp = 0; try { felled(w, e); } catch (x) { return [key, 'ERR ' + x.message]; } TL_TEST.keys.d = false; return [key, Math.round(x) + ',' + Math.round(y)]; } } return null; }, done);
      if (!r) break; done.push(r[0]); let f = 0; const L = [];
      for (const t of F) { const u = await p.evaluate(n => { for (let i = 0; i < n; i++) { const m = TL_TEST.w().m; m.hp = m.hpMax || 1e9; __step(1); } return document.getElementById('cv').toDataURL('image/jpeg', 0.8); }, t - f); f = t; L.push(u.split(',')[1]); }
      const nm = '/tmp/kp_' + id.replace(':', '') + '_' + r[0].replace(/[^\w]/g, '_'); L.forEach((x, i) => fs.writeFileSync(nm + '_' + i + '.jpg', Buffer.from(x, 'base64'))); console.log(id, r.join(' ')); } }
  await b.close(); })();
