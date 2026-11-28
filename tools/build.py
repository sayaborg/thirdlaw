#!/usr/bin/env python3
"""遊べる 1 個の HTML を作る。
  python3 tools/build.py               -> dist/thirdlaw_dev.html（原作の絵。assets/original/art.json）
  python3 tools/build.py --placeholder -> dist/thirdlaw.html（仮の絵。assets/placeholder/art.json）
assets/original/ がなければ、仮の絵で作る。
"""
import os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(root, p), encoding='utf-8').read()
local_art = os.path.join(root, 'assets', 'original', 'art.json')
placeholder = os.path.join(root, 'assets', 'placeholder', 'art.json')
use_local = os.path.exists(local_art) and '--placeholder' not in sys.argv
art_path = local_art if use_local else placeholder
name = 'thirdlaw_dev.html' if use_local else 'thirdlaw.html'
page = rd('src/page.html')
for key in ('/*ART*/', '/*SIM*/', '/*STAGE*/'):
    assert page.count(key) == 1, key
out = page.replace('/*ART*/', open(art_path, encoding='utf-8').read()).replace('/*SIM*/', rd('src/sim.js')).replace('/*STAGE*/', rd('src/stage1.js'))
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', name)
open(dst, 'w', encoding='utf-8').write(out)
print('wrote', dst, len(out), 'bytes')
