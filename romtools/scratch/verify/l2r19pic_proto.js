// 試作の画面：レイノス2 任務 6 の砲 R19 を、添え値 0〜4 ごとに自機の右 80・上 40 px へ移して写す（検証 486 章。実機は l2r19pic.py）。先に python3 tools/build.py。使い方：node l2r19pic_proto.js 出力のフォルダ
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000);
  await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  for (const par of [0, 1, 2, 3, 4]) { const r = await p.evaluate(par => { TL_TEST.go('l2:6'); __step(120); const w = TL_TEST.w(), s = w.st, m = w.m, o = s.d.l2.sp.find(q => q[7] === 'r19' && q[8] === par), X = s.X(o[0] - 60) - m.x, Y = s.Y(o[1]) - m.y;
    m.x += X; m.y += Y; for (const f of m.feet) { f.x += X; f.y += Y; } m.vx = m.vy = 0; VS.kit.l2t.l2free(s, 1); __step(90);
    const e = s.act.find(e => e.h === 'r19' && e.par === par) || s.act.find(e => e.h === 'r19'); e.par = par; e.x = m.x + 80 * .14; e.y = m.y + 40 * .14; __step(1); return { x: Math.round(s.mx(e.x) - s.camL), y: Math.round(s.my(e.y) - s.camT), arm: e.arm }; }, par); console.log(par, JSON.stringify(r)); await p.locator('#cv').screenshot({ path: `${out}/r19p_${par}.png` }); }
  await b.close(); })();
