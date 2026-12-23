// 試作の画面：l2jetpic.py と同じ並び（検証 502 章）。先に python3 tools/build.py。使い方：node l2jetpic_proto.js 出力.png
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(() => { const rows = [['l2:1', 'A', 'Space']].concat(...['l2:5', 'l2:7'].map(s => [['右', 'KeyD'], ['左', 'KeyA'], ['上', 'KeyW'], ['下', 'KeyS'], ['なし', '']].map(q => [s, ...q]))), W = 96, Z = 2, T = [4, 5, 6, 7, 8, 9, 10, 11], cv = document.getElementById('cv'), c = document.createElement('canvas'), log = [];
    c.width = W * Z * T.length; c.height = W * Z * rows.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    rows.forEach(([st, nm, key], r) => { TL_TEST.go(st); __step(st === 'l2:1' ? 400 : 500); const w = TL_TEST.w(), m = w.m, K = TL_TEST.keys, set = v => { if (key) { if (v && !K[key]) dispatchEvent(new KeyboardEvent('keydown', { code: key })); if (!v) dispatchEvent(new KeyboardEvent('keyup', { code: key })); } };
      if (nm === 'A') { set(1); __step(6); set(0); __step(28); }
      for (let f = 0; f <= 18; f++) { set(1); __step(1); const i = T.indexOf(f); if (i < 0) continue; const s = w.st, k = cv.width / s.vw, x = s.mx(m.x) - s.camL, y = s.my(m.y) - s.camT; g.drawImage(cv, (x - W / 2) * k, (y - W / 2) * k, W * k, W * k, i * W * Z, r * W * Z, W * Z, W * Z); }
      set(0); log.push([st, nm, '向き', m.facing, '傾き', (m.th * 57.3).toFixed(0), '速さ', (m.vx / .14 / 60).toFixed(2), (-m.vy / .14 / 60).toFixed(2), '噴射口', JSON.stringify((m.thr || []).map(q => Math.round(Math.hypot(q[2], q[3])))), 'boost', m.boost].join(' ')); });
    return [c.toDataURL('image/png'), log]; });
  console.log(u[1].join('\n')); require('fs').writeFileSync(process.argv[2], Buffer.from(u[0].split(',')[1], 'base64')); await b.close(); })();
