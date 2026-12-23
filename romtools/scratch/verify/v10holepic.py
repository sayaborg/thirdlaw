# ヴァルケン場面 10：岩が崩れたあとの絵（sprites/scene10/collapse_after.png）を、実機で崩したあとの画面と比べる（検証 409 章）
# 使い方：python3 -W ignore romtools/scratch/verify/v10holepic.py [置き場]
import sys, collections; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc10_play.bin', 'rb').read()); e.run(1); u = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000]); w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
w(0x15B2, 0xC9E5); w(0x15B4, 0x8283)
for f in range(3000):
    w(0x14D4, 256); e.step(['RIGHT'] if f % 200 < 190 else ['RIGHT', 'B'])
    if u(0x19D4): break
print('崩れ始め f', f, 'カメラ', u(0x1C0), u(0x1C2)); P = np.array(Image.open('assets/original/sprites/scene10/collapse_after.png').convert('RGB')).astype(int); fill = (P == (40, 24, 56)).all(2); top = None
for k in range(400):
    w(0x14D4, 256); e.step(['LEFT'] if u(0x1C0) > 300 else [])
    if k < 200 or k % 10: continue
    s = np.array(e.em.get_screen())[:224, :, :3].astype(int); x, y = 352 - u(0x1C0), 256 - u(0x1C2)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            x0, y0, x1, y1 = max(0, x + dx), max(0, y + dy), min(256, x + dx + 80), min(224, y + dy + 64)
            if x1 - x0 < 40 or y1 - y0 < 30: continue
            sl = (slice(y0 - y - dy, y1 - y - dy), slice(x0 - x - dx, x1 - x - dx)); q, m, t = P[sl], fill[sl], s[y0:y1, x0:x1]; g = float((np.abs(q - t).max(2) <= 24)[~m].mean())
            if top is None or g > top[0]: top = (g, dx, dy, int((~m).sum()), k, u(0x1C0), u(0x1C2), collections.Counter(map(tuple, t[m].tolist())).most_common(3)); im = s
print('岩の点の合う割合・ずれ・点の数・f・カメラ', top[:7] if top else None); print('絵の「何も無い所」（埋め草の色）の画面の色', top[7] if top else None)
if top and len(sys.argv) > 1: Image.fromarray(im.astype(np.uint8)).save(sys.argv[1] + '/v10hole_scr.png')
