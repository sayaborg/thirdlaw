# l2walkrom.py と同じ任務・同じ距離ごとに開発版を撮り、原作の下に並べる。 dist を http.server 8124 で配ってから python3 l2walkdev.py 出力先 任務 …
import sys, json, io, base64; from PIL import Image; from playwright.sync_api import sync_playwright
out = sys.argv[1]
JS = """([n, D]) => { TL_TEST.go('l2:' + n); const w = TL_TEST.w(), s = w.st, m = w.m; if (w.enter) w.enter = null; const x0 = s.mx(m.x), R = []; let i = 0, still = 0, last = x0, f = 0;
  for (; f < 4000 && i < D.length; f++) { const x = s.mx(m.x);
    if (x - x0 >= D[i]) { TL_TEST.draw(); const C = {}; for (const e of w.enemies) (C[(e.h || e.type)] ??= []).push([Math.round(s.mx(e.x) - x), Math.round(s.my(e.y) - s.my(m.y))]); R.push([f, D[i], C, document.getElementById('cv').toDataURL()]); i++; }
    still = Math.abs(x - last) < .1 ? still + 1 : 0; last = x; m.hp = m.hpMax || m.hp; const j = still > 20 && f % 64 < 30;
    for (let k = 0; k < 4; k++) GM.tick(w, { mx: 1, jump: j, jumpPressed: j && f % 64 === 0 && !k }); }
  return [f, s.mx(m.x) - x0, R]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg = b.new_page(viewport={'width': 1000, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:8124/thirdlaw_dev.html'); pg.wait_for_function("typeof TL_TEST == 'object'"); pg.evaluate("() => { document.getElementById('mClose').click(); }")
    for n in sys.argv[2:]:
        r = json.load(open(f'{out}/walk{n}.json')); f, x, R = pg.evaluate(JS, [int(n), r['D']]); a = Image.open(f'{out}/walk{n}.png'); o = Image.new('RGB', (352 * len(r['D']), 482)); o.paste(a, (0, 0)); print('==', n, '終わり f', f, 'x', round(x), errs[-1:], flush=True); errs.clear()
        for i, (g, d, C, u) in enumerate(R): o.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((352, 240), 0), (352 * i, 242)); print(d, g, json.dumps(C)[:330])
        o.save(f'{out}/walk{n}_cmp.png')
    b.close()
