// 試作：ヴァルケン場面 12・13 の空の照り返しの高さ（面の状態の欄 backUp）と、場面 10 の滝のこまを毎 f 読む（検証 483 章）。先に python3 tools/build.py。使い方：node vglow_proto.js [f の数]
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000);
  for (const s of ['v:12', 'v:13']) console.log(s, JSON.stringify(await p.evaluate(([s, N]) => { document.getElementById('mClose').click(); TL_TEST.god(1); TL_TEST.go(s); const o = []; __step(60); for (let i = 0; i < N; i++) { __step(1); o.push(TL_TEST.w().st.backUp); } return o; }, [s, +(process.argv[2] || 160)])));
  await b.close(); })();
