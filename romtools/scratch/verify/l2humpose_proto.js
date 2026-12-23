// 試作の画面：レイノス2 の人型を自機のそばへ置き、動く間に姿の絵（胴・脚の組）が替わった所を 1 コマずつ切り出して 1 枚に並べる（検証 491 章。試作 533 の照らし）
// 先に python3 tools/build.py。使い方：node l2humpose_proto.js 出力のフォルダ [f 900]。出力：pose_面_種類.png（左から時の順、10 コマずつ折り返し）と、コマの速さ・足の一覧
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2], N = +(process.argv[3] || 900);
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } }; });
  await p.goto('file://' + path.join(__dirname, '../../../dist/thirdlaw_dev.html')); await p.waitForTimeout(1000);
  await p.evaluate(() => { document.getElementById('mClose').click(); TL_TEST.god(1); });
  for (const [id, h] of [['l2:1', 'r1'], ['l2:1', 'r26'], ['l2:2', 'r9'], ['l2:3', ''], ['l2:4', 'r2'], ['l2:4', 'r1'], ['l2:5', 'r14'], ['l2:5', 'r21'], ['l2:6', 'r21'], ['l2:6', 'r14']]) { await p.evaluate(([id, h]) => { TL_TEST.go(id); __step(120); const w = TL_TEST.w(), s = w.st, m = w.m, o = h && s.d.l2.sp.find(q => q[7].startsWith(h));   // その種類が出る所の左 60 px へ自機を運ぶ
    if (o) { const X = s.X(o[0] - 60) - m.x, Y = s.Y(o[1]) - m.y; m.x += X; m.y += Y; for (const f of m.feet) { f.x += X; f.y += Y; } m.vx = m.vy = 0; } VS.kit.l2t.l2free(s, 1); }, [id, h]);
    const r = await p.evaluate(N => { const S = {}, cv = document.getElementById('cv'), k = 3 /* 画面は 360 px ぶんで、左右に 20 px ずつ広い */, W = 72, H = 72, one = {};
      for (let f = 0; f < N; f++) { __step(1); const w = TL_TEST.w(), s = w.st;
        for (const e of s.act || []) { const n = e.vart, m = e.w && e.w.m; if (!m || !(e.hp > 0)) continue; if (!one[n] || !(one[n].hp > 0)) one[n] = e; if (one[n] !== e || f % 30) continue; const i = Object.keys(one).indexOf(n), X = w.m.x + (i % 2 ? -90 : 90) * .14 - m.x, Y = w.m.y + 8 * .14 - m.y; if (Math.abs(X) < 22 && Math.abs(Y) < 11) continue; m.x += X; m.y += Y; e.x += X; e.y += Y; for (const q of m.feet) { q.x += X; q.y += Y; } m.vx = m.vy = 0; }   // 種類ごとに 1 機を、自機から遠ければ左右 90 px へ運ぶ
        for (const e of s.act || []) { if (!(e.hp > 0) || !(e.w && e.w.m) || one[e.vart] !== e) continue; const x = s.mx(e.x) - s.camL + 20, y = s.my(e.y) - s.camT; if (x < 20 || x > 340 || y < 30 || y > 215) continue;
          const m = e.w.m, u = 0.14 * 60, v = m.vx * (e.face < 0 ? -1 : 1) / u, on = m.feet.map(q => q.st).join('/'), key = on.replace(/SW/g, 'ST') + (on.includes('ST') || on.includes('RL') ? '' : (v >= 1 ? '前' : v > -1 ? '遅' : '後') + (m.vy < -1.3 ? '落' : '')), n = e.vart, R = S[n] = S[n] || { c: null, i: 0, L: [], seen: {} };
          R.seen[key] = (R.seen[key] || 0) + 1; if (R.seen[key] > 3 && R.seen[key] % 40 || R.i >= 30) continue;
          if (!R.c) { R.c = document.createElement('canvas'); R.c.width = W * k * 10; R.c.height = H * k * 3; }
          R.c.getContext('2d').drawImage(cv, (x - W / 2) * k, (y - H / 2) * k, W * k, H * k, (R.i % 10) * W * k, Math.floor(R.i / 10) * H * k, W * k, H * k); R.L.push(R.i++ + ':' + key + ' v' + v.toFixed(1) + ' 傾' + Math.round(m.th * 57.3)); } }
      return Object.fromEntries(Object.entries(S).filter(([, R]) => R.c).map(([n, R]) => [n, { u: R.c.toDataURL('image/png'), L: R.L }])); }, N);
    for (const n in r) { require('fs').writeFileSync(`${out}/pose_${id.replace(':', '')}_${h}_${n}.png`, Buffer.from(r[n].u.split(',')[1], 'base64')); console.log(id, h, n, r[n].L.join(' | ')); } }
  await b.close(); })();
