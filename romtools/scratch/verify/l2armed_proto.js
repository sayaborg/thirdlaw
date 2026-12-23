// 試作の画面：レイノス2 の銃・腕が回る機体を、自機の右上・右・右下・左へ置いて写す（検証 488 章。試作 531 の照らし）。先に python3 tools/build.py。使い方：node l2armed_proto.js 出力のフォルダ
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  for (const id of ['l2:1', 'l2:2', 'l2:3', 'l2:4', 'l2:5']) { await p.evaluate(id => TL_TEST.go(id), id); const seen = {};
    for (let i = 0; i < 45; i++) { const r = await p.evaluate(() => { __step(40); const w = TL_TEST.w(), s = w.st; if (!s.act) return []; return s.act.filter(e => e.hp > 0 && e.arm != null).map(e => [e.h, Math.round(s.mx(e.x) - s.camL), Math.round(s.my(e.y) - s.camT), Math.round(e.arm)]).filter(q => q[1] > 40 && q[1] < 280 && q[2] > 30 && q[2] < 200); });
      for (const q of r) { const n = (seen[q[0]] = (seen[q[0]] || 0) + 1); if (n <= 2) { console.log(id, i, JSON.stringify(q)); await p.locator('#cv').screenshot({ path: `${out}/a_${id.replace(':', '')}_${q[0]}_${n}.png` }); } }
      await p.keyboard.down('KeyD'); } await p.keyboard.up('KeyD'); }
  await b.close(); })();
