// 試作：画面に描いた vx_ の絵ごとに、横を返したかと自機のいる側を数える（検証 395 章）。先に python3 tools/build.py。使い方：node romtools/scratch/verify/face_proto.js 面…
//  canvas の drawImage を包んで、絵の名前（data URI から）と、そのときの横の倍率の符号を取る。自機は 60 f ごとに画面の左右へ置き直す
const { chromium } = require('playwright'), path = require('path'), root = path.join(__dirname, '../../..'), art = require(root + '/assets/original/art.json');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } };
    const P = CanvasRenderingContext2D.prototype, d = P.drawImage; window.__rec = null; P.drawImage = function (im, ...a) { if (window.__rec && im.src) { const m = this.getTransform(); window.__rec(im.src, m, a); } return d.call(this, im, ...a); }; });
  await p.goto('file://' + root + '/dist/thirdlaw_dev.html'); await p.waitForTimeout(1000);
  const names = {}; for (const k in art) if (k.startsWith('vx_') && !k.startsWith('vx_shot')) names[art[k]] = (names[art[k]] ? names[art[k]] + '=' : '') + k.slice(3);
  await p.evaluate(n => { window.__n = n; document.getElementById('start').click(); TL_TEST.god(1); }, names);
  for (const id of process.argv.slice(2)) { const r = await p.evaluate(id => { TL_TEST.go(id); const C = {}; let e = null;
      for (let f = 0; f < 1500; f += 20) { __step(19); const w = TL_TEST.w(), s = w.st, cv = document.getElementById('cv');
        window.__rec = (src, m, a) => { const k = __n[src]; if (!k) return; const x = a.length > 4 ? a[a.length - 4] + a[a.length - 2] / 2 : a[0] + a[2] / 2; (window.__hit = window.__hit || []).push([k, m.a < 0 ? '返し' : 'そのまま', m.a * x + m.c * 0 + m.e]); };
        window.__hit = []; const m = w.m; if (s && s.X && s.camL !== undefined && f % 120 === 60) m.x = s.X(s.camL + (f % 240 === 60 ? 40 : 210)); __step(1); window.__rec = null; const mx = m.x;
        const all = w.enemies.concat(w.deco || []); for (const [k, fl] of window.__hit) { const en = all.find(q => k.split('=').some(z => z === q.vart || z === q.type)); const side = en ? (mx > en.x ? '自機が右' : '自機が左') + (en.face ? (en.face > 0 ? '・face右' : '・face左') : '') : '？'; const key = k + '|' + side + '・' + fl; C[key] = (C[key] || 0) + 1; } }
      return C; }, id); const G = {}; for (const k in r) { const [n, v] = k.split('|'); (G[n] = G[n] || []).push(v + ' ' + r[k]); } console.log('== ' + id); for (const n in G) console.log(n, G[n].join(' ')); }
  await b.close(); })();
