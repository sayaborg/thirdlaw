// 試作の画面：場面 1（stage2.js）で敵の弾が出ている所を拡大して並べ、弾の絵の名前と、置いた飾りの数を出す（検証 504）。先に python3 tools/build.py。使い方：node vstage2trail_proto.js 出力.png [何 f まで]
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(N => { const W = 96, Z = 2, cv = document.getElementById('cv'), c = document.createElement('canvas'), log = []; c.width = W * Z * 6; c.height = W * Z * 4; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; TL_TEST.go('v:1'); __step(200); let k = 0, next = 0; const seen = {};
    for (let f = 0; f < N && k < 24; f++) { __step(1); const w = TL_TEST.w(), s = w.st; for (const e of w.enemies) if (e.type) seen[e.type] = (seen[e.type] || 0) + 1; const q = cv.width / s.vw, a = w.shots.filter(z => !z.own && !z.dead && s.mx(z.x) - s.camL > 20 && s.mx(z.x) - s.camL < 236);
      const z = a.find(z => z.mis) && k % 2 ? a.find(z => z.mis) : a.find(z => !z.mis) || a[0]; if (!z || f < next) continue; next = f + 12;
      g.drawImage(cv, (s.mx(z.x) - s.camL - W / 2) * q, (s.my(z.y) - s.camT - W / 2) * q, W * q, W * q, k % 6 * W * Z, Math.floor(k / 6) * W * Z, W * Z, W * Z); log.push([f, z.mis ? 'mis' : 'shot', z.art, z.mv, 'out ' + z.out, '飾り ' + (w.motes || w.flecks || []).length].join(' ')); k++; }
    return [c.toDataURL('image/png'), log.concat(JSON.stringify(seen))]; }, +(process.argv[3] || 3000));
  console.log(u[1].join('\n')); require('fs').writeFileSync(process.argv[2], Buffer.from(u[0].split(',')[1], 'base64')); await b.close(); })();
