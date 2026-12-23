// 試作の画面：レイノス2 の敵の誘導弾と煙を、面ごとに出た時から 12・18・24・30 f で切り出す（検証 502 章）。使い方：node l2tailpic_proto.js 出力.png 面 …
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(sts => { const T = [12, 18, 24, 30], W = 96, Z = 3, cv = document.getElementById('cv'), c = document.createElement('canvas'), log = []; c.width = W * Z * T.length; c.height = W * Z * sts.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    sts.forEach((st, r) => { TL_TEST.go(st); const w = TL_TEST.w(), s = w.st; let q = null, a = 0; for (let f = 0; f < 6000 && !(q && a > 30); f++) { __step(1); if (q) { a++; if (!w.enemies.includes(q)) { q = null; continue; } const i = T.indexOf(a); if (i >= 0) { const k = cv.width / s.vw; g.drawImage(cv, (s.mx(q.x) - s.camL - W / 2) * k, (s.my(q.y) - s.camT - W / 2) * k, W * k, W * k, i * W * Z, r * W * Z, W * Z, W * Z); log.push([st, f, q.vart, a, s.mx(q.x) - s.camL, s.my(q.y) - s.camT].join(' ')); } }
      else { q = w.enemies.find(o => o.h === 'msl' && Math.abs(s.mx(o.x) - s.camL - s.vw / 2) < 130 && Math.abs(s.my(o.y) - s.camT - 112) < 90) || null; a = 0; } } if (!q) log.push(st + ' 誘導弾なし'); });
    return [c.toDataURL('image/png'), log]; }, process.argv.slice(3));
  console.log(u[1].join('\n')); require('fs').writeFileSync(process.argv[2], Buffer.from(u[0].split(',')[1], 'base64')); await b.close(); })();
