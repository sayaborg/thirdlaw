#!/usr/bin/env python3
"""調整画面（機体の絵と関節・噴射口の位置を決める道具）を作る。
  python3 tools/tuner/build_tuner.py -> dist/mech_tuner.html
絵は assets/original/art_tuner.json から読む（原作の絵。関節を絵に合わせるための道具なので、仮の絵では使わない）。
"""
import os, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here))
art = os.path.join(root, 'assets', 'original', 'art_tuner.json')
if not os.path.exists(art): sys.exit('assets/original/art_tuner.json がありません。')
head = open(os.path.join(here, 'tuner_head.html'), encoding='utf-8').read()
body = open(os.path.join(here, 'tuner_body.html'), encoding='utf-8').read()
assert body.count('/*ART*/') == 1
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', 'mech_tuner.html')
open(dst, 'w', encoding='utf-8').write(head + body.replace('/*ART*/', open(art, encoding='utf-8').read()))
print('wrote', dst)
