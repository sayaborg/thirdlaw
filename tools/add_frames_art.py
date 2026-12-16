#!/usr/bin/env python3
"""assets/original/frames/ から選んだコマを assets/original/art.json に足す（原作の絵。assets/original の外へは出さない）。
使い方: python3 tools/add_frames_art.py   → 足した絵の [幅, 高さ, 基準 x, 基準 y] を表示する"""
import json, io, base64
from PIL import Image
PICK = {  # 試作での名前: (frames の名前, コマの番号)
    's2turret': ('scene1/k26', 2), 's2mine': ('scene1/fx_AFD9', 0), 's2mineB': ('scene1/fx_AFD9', 1), 's2e28': ('scene1/k28', 0),
}
ix = json.load(open('assets/original/frames/index.json')); art = json.load(open('assets/original/art.json')); meta = {}
for name, (lab, i) in PICK.items():
    f = ix[lab]['frames'][i]; im = Image.open('assets/original/frames/%s.png' % lab).crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    b = io.BytesIO(); im.save(b, 'PNG'); art[name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); meta[name] = [f['w'], f['h'], f['ax'], f['ay']]
json.dump(art, open('assets/original/art.json', 'w'))
print(json.dumps(meta))
