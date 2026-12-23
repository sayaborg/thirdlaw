// 試作：面の決めた所に自機を置き、画面を撮る（検証 415 章）。先に python3 tools/build.py。実機の画面（vsidehw.py）と並べて見る。画面は /tmp にだけ置く
//  使い方：node romtools/scratch/verify/side_proto.js 出す所 名前,面,地図の横,縦[,f[,カメラ横]] …　（勝手に進む面は、カメラ横を毎 f 書いて運ぶ）
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); TL_TEST.god(1); });
  for (const a of process.argv.slice(3)) { const [nm, id, x, y, n, c] = a.split(','); await p.evaluate(i => TL_TEST.go(i), id);
    const r = await p.evaluate(([x, y, n, c]) => { for (let i = 0; i < n; i++) { const w = TL_TEST.w(), m = w.m, s = w.st; if (c) s.camL = c; const dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; m.vx = m.vy = 0; m.th = 0; m.om = 0; __step(1); }
      const w = TL_TEST.w(), s = w.st; return [TL_TEST.stage(), Math.round(s.camL), Math.round(s.camT), Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y))]; }, [+x, +y, +(n || 90), +(c || 0)]);
    await p.locator('#cv').screenshot({ path: `${out}/${nm}_proto.png` }); console.log(nm, '面', r[0], 'カメラ', r[1], r[2], '自機の地図', r[3], r[4]); }
  await b.close(); })();
