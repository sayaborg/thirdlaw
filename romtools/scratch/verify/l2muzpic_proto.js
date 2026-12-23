// 試作の画面：レイノス2 の自機に武器を 1 つずつ持たせて撃ち、撃った f からの姿を並べる（検証 495 章。l2muzpic.py と同じ並び）。先に python3 tools/build.py。使い方：node l2muzpic_proto.js 出力.png 武器の名前 …
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2], ks = process.argv.slice(3), T = [-3, 0, 1, 2, 4, 6, 9, 13];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  const rows = []; for (const nm of ks) {   // 武器で画面の倍率が変わるので、武器ごとに開き直し、見える広さ s.vw で割って切り出す
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(([ks, T]) => { const cv = document.getElementById('cv'), W = 112, H = 72, c = document.createElement('canvas'), log = []; c.width = W * 2 * T.length; c.height = H * 2 * ks.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    ks.forEach((nm, r) => { TL_TEST.go('l2:1'); __step(400); const w = TL_TEST.w(), m = w.m; m.wv = l2Arms([nm]); __step(160); const L = []; let at = null; const wp = m.wv.ws[nm], a0 = wp.mag;
      for (let f = 0; f < 140; f++) { TL_TEST.fire(at == null && f > 6); __step(1); w.shots.length = Math.min(w.shots.length, 40); const s = w.st, k = cv.width / s.vw, x = s.mx(m.x) - s.camL + 14 * m.facing, y = s.my(m.y) - s.camT - 4, q = document.createElement('canvas'); q.width = W * 2; q.height = H * 2; const h = q.getContext('2d'); h.imageSmoothingEnabled = false; h.drawImage(cv, (x - W / 2) * k, (y - H / 2) * k, W * k, H * k, 0, 0, W * 2, H * 2); L.push(q);
        if (at == null && wp.mag !== a0) at = f; if (at != null && f >= at + 14) break; }
      TL_TEST.fire(false); log.push(nm + ' 撃った f ' + at + ' 向き ' + m.facing); if (at != null) T.forEach((t, i) => g.drawImage(L[Math.max(0, at + t)], i * W * 2, r * H * 2)); });
    return [c.toDataURL('image/png'), log]; }, [[nm], T]);
  rows.push(u[0]); console.log(u[1].join('\n')); }
  const all = await p.evaluate(async rows => { const I = await Promise.all(rows.map(async u => { const i = new Image(); i.src = u; await i.decode(); return i; })), c = document.createElement('canvas'); c.width = I[0].width; c.height = I[0].height * I.length; I.forEach((i, r) => c.getContext('2d').drawImage(i, 0, r * i.height)); return c.toDataURL('image/png'); }, rows);
  require('fs').writeFileSync(out, Buffer.from(all.split(',')[1], 'base64')); await b.close(); })();
