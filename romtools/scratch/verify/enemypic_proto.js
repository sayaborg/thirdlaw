// 試作の画面から、決めた種類の敵（絵の名前 pic・vart・type・h のどれかに語が入る物）のまわりを、決めた f おきに切り出して並べる（検証 508）。先に python3 tools/build.py
//  使い方：node enemypic_proto.js 出力.png 面 語 [待つ f=60] [間 f=8] [枚数=24] [幅 px=64] [自機を置く所 横,縦 px（面の座標。無ければそのまま）]
const { chromium } = require('playwright'), path = require('path'), [, , out, st, word, wait = 60, gap = 8, n = 24, wd = 64, at] = process.argv;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(([st, word, wait, gap, n, W, at]) => { const Z = 3, C = 6, cv = document.getElementById('cv'), c = document.createElement('canvas'), log = []; c.width = W * Z * C; c.height = W * Z * Math.ceil(n / C); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; TL_TEST.go(st); __step(2);
    if (at) { const w = TL_TEST.w(), s = w.st, m = w.m, [x, y] = at.split(',').map(Number), dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; }
    __step(wait);
    for (let i = 0, k = 0; k < n && i < 6000; i++) { __step(i ? 1 : 0); const w = TL_TEST.w(), s = w.st, q = cv.width / s.vw, e = w.enemies.concat(w.shots).find(e => [e.pic, e.vart, e.type, e.h, e.art].some(v => typeof v === 'string' && v.includes(word))); if (!e || i % gap) continue;
      const X = s.mx(e.x) - s.camL, Y = s.my(e.y) - s.camT; if (X < 0 || X > s.vw || Y < 0 || Y > s.vh) continue; g.drawImage(cv, (X - W / 2) * q, (Y - W / 2) * q, W * q, W * q, k % C * W * Z, Math.floor(k / C) * W * Z, W * Z, W * Z); log.push([i, X.toFixed(0), Y.toFixed(0), 'a8', e.a8, 'top', e.top && e.top.fr].join(' ')); k++; }
    return [c.toDataURL('image/png'), log.length ? log : TL_TEST.w().enemies.slice(0, 12).map(e => [e.type, e.pic, e.vart, e.h].join(','))]; }, [st, word, +wait, +gap, +n, +wd, at]);
  console.log(u[1].join('\n')); require('fs').writeFileSync(out, Buffer.from(u[0].split(',')[1], 'base64')); await b.close(); })();
