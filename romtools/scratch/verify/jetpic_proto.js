// 試作の画面：自機の噴射の光を、面と押し方ごとに 1 f おきに並べる（検証 503 章。vljetpic.py と同じ形）。先に python3 tools/build.py。使い方：node jetpic_proto.js 出力.png 面:キー:待つ f:前の f …（キーは D・A・W・S・Space。前の f だけ押してから 10 f）
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(rows => { const W = 80, Z = 2, N = 10, cv = document.getElementById('cv'), c = document.createElement('canvas'), log = []; c.width = W * Z * N; c.height = W * Z * rows.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    rows.forEach((row, r) => { const a = row.split(','), [st, k, wait, pre] = a, code = k === 'Space' ? k : 'Key' + k; TL_TEST.go(st); __step(+wait); const w = TL_TEST.w(), m = w.m, B = [];
      if (code === 'Space') { dispatchEvent(new KeyboardEvent('keydown', { code })); __step(6); dispatchEvent(new KeyboardEvent('keyup', { code })); __step(6); }
      dispatchEvent(new KeyboardEvent('keydown', { code })); __step(+pre);
      for (let f = 0; f < N; f++) { __step(1); const s = w.st, q = cv.width / s.vw; B.push((m.boost || 0).toFixed(2)); g.drawImage(cv, (s.mx(m.x) - s.camL - W / 2) * q, (s.my(m.y) - s.camT - W / 2) * q, W * q, W * q, f * W * Z, r * W * Z, W * Z, W * Z); }
      dispatchEvent(new KeyboardEvent('keyup', { code })); log.push(row + ' boost ' + B.join(' ')); });
    return [c.toDataURL('image/png'), log]; }, process.argv.slice(3));
  console.log(u[1].join('\n')); require('fs').writeFileSync(process.argv[2], Buffer.from(u[0].split(',')[1], 'base64')); await b.close(); })();
