# l2pairrom.py の一覧と同じ任務・同じ所に開発版の自機を置き、画面を撮って原作と横に並べる。
# 使い方：dist を http.server 8124 で配ってから python3 romtools/scratch/verify/l2pairdev.py 出力先 [待つ f]
import sys, json, asyncio, io; from PIL import Image; from playwright.sync_api import sync_playwright
out = sys.argv[1]; wait = int(sys.argv[2]) if len(sys.argv) > 2 else 90; R = json.load(open(out + '/rom.json'))
JS = """([n, x, y, gl, z, wait]) => new Promise(done => { TL_TEST.go('l2:' + n); const w = TL_TEST.w(), s = w.st; if (w.enter) w.enter = null; w.ghost = true;
  const m = w.m, X = s.X(x - s.d.l2.o[0] + 1024), Y = s.Y(y - s.d.l2.o[1] + 1024), dx = X - m.x, dy = Y + .5 - Math.min(...m.feet.map(f => f.y)); s.gl = gl; s.z = s.zt = z; s.zMark = 1; s.zn.stop = 1; s.seq = []; s.movers = [];
  m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; const L = s.lim; s.lim = [0, s.W, 0, s.H]; const f0 = s.f; let k = 0;
  for (let i = 0; i < wait; i++) { for (let k = 0; k < 4; k++) GM.tick(w, {}); m.hp = m.hpMax || m.hp; }
  TL_TEST.draw(); done({ url: document.getElementById('cv').toDataURL(), me: [s.mx(m.x), s.my(Math.min(...m.feet.map(f => f.y)))], cam: [s.camL, s.camT, s.z], en: w.enemies.map(e => [e.h || e.type, Math.round(s.mx(e.x)), Math.round(s.my(e.y)), e.hp]) }); })"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__('shutil').which('chromium')); pg = b.new_page(viewport={'width': 1000, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:8124/thirdlaw_dev.html'); pg.wait_for_function("typeof TL_TEST == 'object'"); fr = pg
    pg.evaluate("() => { document.getElementById('mClose').click(); }")
    import base64
    for r in R:
        if r['x'] > 1e6: continue
        try: q = fr.evaluate(JS, [r['n'], r['x'], r['y'], r['gl'], r['z'] or 256, wait])
        except Exception as e: print(r['st'], 'ERR', str(e)[:300]); continue
        if 'err' in q: print(r['st'], q, errs[-1:]); continue
        im = Image.open(io.BytesIO(base64.b64decode(q['url'].split(',')[1]))).convert('RGB').resize((660, 462), 0); a = Image.open(f"{out}/{r['st']}_rom.png").convert('RGB').resize((660, 480), 0)
        o = Image.new('RGB', (1330, 480)); o.paste(a, (0, 0)); o.paste(im, (670, 9)); o.save(f"{out}/{r['st']}_pair.png"); print(r['st'], q['me'], q['cam'], q['en'][:12], errs[-1:]); errs.clear()
    b.close()
