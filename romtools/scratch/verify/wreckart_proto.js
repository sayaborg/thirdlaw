// 試作：画面を撮り、近くの敵を全部倒して、もう一度撮る（検証 408 章）。先に python3 tools/build.py。画面は /tmp にだけ置く 〔410 章：倒す道 felled は画面から呼べないので、地図の書きかえ breakMap だけ直に呼ぶ〕
//  使い方：node romtools/scratch/verify/wreckart_proto.js 出す所 面,地図の横,縦 …
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('start').click(); TL_TEST.god(1); });
  for (const a of process.argv.slice(3)) { const [id, x, y] = a.split(','), k = id.replace(':', '') + '_' + x;
    const at = (kill) => p.evaluate(([x, y, kill]) => { let r = []; for (let i = 0; i < (kill ? 420 : 90); i++) { const w = TL_TEST.w(), m = w.m, s = w.st, dx = s.X(x) - m.x, dy = s.Y(y) - m.y; if (kill ? i < 420 : 1) { m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; m.vx = m.vy = 0; m.th = 0; m.om = 0; }
        if (kill && i < 60 && i % 10 === 0) for (const e of w.enemies) if (e.hp > 0 && !e.inv && Math.abs(e.x - m.x) < 40 && Math.abs(e.y - m.y) < 40) { r.push((e.vart || e.type) + '@' + Math.round(s.mx(e.x)) + ',' + Math.round(s.my(e.y))); e.hp = 0; if (e.brk) w.st.breakMap(e.brk); } __step(1); } return r; }, [+x, +y, kill]);
    await p.evaluate(i => TL_TEST.go(i), id); await at(0); const cv = p.locator('#cv'); await cv.screenshot({ path: `${out}/${k}_a.png` }); const r = await at(1); await cv.screenshot({ path: `${out}/${k}_b.png` }); console.log(a, '倒した', r.join(' ')); }
  await b.close(); })();
