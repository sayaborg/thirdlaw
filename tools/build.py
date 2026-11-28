#!/usr/bin/env python3
"""遊べる 1 個の HTML を作る。
  python3 tools/build.py               -> dist/thirdlaw_dev.html（原作の絵とステージ。assets/original/ の art.json と stage1.js）
  python3 tools/build.py --placeholder -> dist/thirdlaw.html（仮の絵と仮のステージ。assets/placeholder/ の art.json と stage1.js）
assets/original/ がなければ、仮の絵と仮のステージで作る。
"""
import os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(root, p), encoding='utf-8').read()
local_art = os.path.join(root, 'assets', 'original', 'art.json')
placeholder = os.path.join(root, 'assets', 'placeholder', 'art.json')
local_stage = os.path.join(root, 'assets', 'original', 'stage1.js')
use_local = os.path.exists(local_art) and os.path.exists(local_stage) and '--placeholder' not in sys.argv
art_path = local_art if use_local else placeholder
name = 'thirdlaw_dev.html' if use_local else 'thirdlaw.html'
page = rd('src/page.html')
for key in ('/*ART*/', '/*SIM*/', '/*STAGE*/'):
    assert page.count(key) == 1, key
out = page.replace('/*ART*/', open(art_path, encoding='utf-8').read()).replace('/*SIM*/', rd('src/sim.js')).replace('/*STAGE*/', rd(('assets/original' if use_local else 'assets/placeholder') + '/stage1.js') + '\n' + rd('src/stage.js') + '\n' + rd('src/arena.js'))
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', name)
open(dst, 'w', encoding='utf-8').write(out)
print('wrote', dst, len(out), 'bytes')
