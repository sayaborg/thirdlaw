# l2filmrom.py の一覧と同じ所に開発版の自機を置き、（任務 2 の基地の中は区域を替えてから）同じ間で撮って原作の下に並べる。 dist を http.server 8124 で配ってから python3 l2filmdev.py 出力先 状態 …
import sys, json, asyncio, io, base64; from PIL import Image; from playwright.sync_api import sync_playwright
out = sys.argv[1]
JS = """([n, x, y, gl, z, step, count, zone]) => { TL_TEST.go('l2:' + n); const w = TL_TEST.w(), s = w.st; if (w.enter) w.enter = null; w.ghost = true;
  const m = w.m, X = s.X(x - s.d.l2.o[0] + 1024), Y = s.Y(y - s.d.l2.o[1] + 1024), dx = X - m.x, dy = Y + .5 - Math.min(...m.feet.map(f => f.y)); s.gl = gl; s.z = s.zt = z; s.zMark = 1; s.zn.stop = 1;
  m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; s.lim = [0, s.W, 0, s.H]; const U = [], run = k => { for (let i = 0; i < 4 * k; i++) GM.tick(w, {}); m.hp = m.hpMax || m.hp; };
  if (zone) VS.kit.l2t.l2do(s, w, { zone: 1, base: 1 });
  run(90); for (let i = 0; i < count; i++) { TL_TEST.draw(); U.push(document.getElementById('cv').toDataURL()); run(step); } return U; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg = b.new_page(viewport={'width': 1000, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:8124/thirdlaw_dev.html'); pg.wait_for_function("typeof TL_TEST == 'object'"); pg.evaluate("() => { document.getElementById('mClose').click(); }")
    for st in sys.argv[2:]:
        r = json.load(open(f'{out}/{st}_film.json')); U = pg.evaluate(JS, [r['n'], r['x'], r['y'], r['gl'], r['z'] or 256, r['step'], r['count'], 'base' in st]); a = Image.open(f'{out}/{st}_film.png'); W = 352
        o = Image.new('RGB', (W * r['count'], 482))
        o.paste(a, (0, 0)); [o.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((W, 240), 0), (W * i, 242)) for i, u in enumerate(U)]; o.save(f'{out}/{st}_cmp.png'); print(st, errs[-1:], flush=True); errs.clear()
    b.close()
