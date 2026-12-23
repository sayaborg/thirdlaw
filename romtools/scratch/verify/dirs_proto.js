// 試作の画面で、向きのある絵を 16 の向きに 1 つずつ置いて写す（検証 509）。円に並べ、中心から外へ向かう向きに撃つ・飛ぶ形にする。先に python3 tools/build.py
//  使い方：node dirs_proto.js 出力.png 面 shot|turret 絵の名前。写した絵は docs に置かない
const { chromium } = require('playwright'), path = require('path'), [, , out, st, kind, art] = process.argv;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  const u = await p.evaluate(([st, kind, art]) => { TL_TEST.go(st); __step(40); const w = TL_TEST.w(), s = w.st, P = s.X(1) - s.X(0), cx = s.X(s.camL + s.vw / 2), cy = s.Y(s.camT + s.vh / 2), R = 70 * P; w.enemies.length = 0; w.shots.length = 0;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = Math.cos(a), n = Math.sin(a), at = { x: cx + R * c, y: cy + R * n };
      if (kind === 'shot') w.shots.push({ ...at, vx: c * 1e-3, vy: n * 1e-3, art, dmg: 0, life: 9, age: 0, r: 0, p: 0 }); else { const e = { ...at, type: 'turret', art, hp: 1e9, hp0: 1e9, inv: 1 }; Object.defineProperty(e, 'ang', { get: () => a, set() {}, enumerable: true }); w.enemies.push(e); } }
    __step(1); return document.getElementById('cv').toDataURL('image/png'); }, [st, kind, art]);
  require('fs').writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
