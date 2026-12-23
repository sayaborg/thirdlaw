"""ヴァルケン場面 8 のシャトルの絵（試作 528。検証 481.3。実）：本体は背景の面に描かれ、画面の端で少しずつ書き足される。自機を動かして全体を見て回り、上の砲（処理 $82:BAC4）の位置を基準に、面のますをつなぎ合わせる。
  透明は、色の番号 0 の点だけ（〔訂正 試作 528〕前の stitch_shuttle.png は画面の写しから暗い色を抜いたので、噴射口や筒の先の黒い所まで透けていた）。
  python3 -W ignore romtools/valken_shuttle.py   → assets/original/sprites/scene8/shuttle.png。上の砲の点が、絵の左上からどこかも出す"""
import os, sys, struct
import numpy as np
from collections import Counter
from PIL import Image
from emu import Emu
from bg import bgmap
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
C = 400, 700   # 組み立てる紙の中の、上の砲の点
def guns(r): g = lambda a: struct.unpack_from('<h', r, a)[0]; return sorted((g(b + 0x26), g(b + 0x22)) for b in range(0x1578, 0x17F6, 0x3A) if g(b) & 0xFFFF == 0xBAC4)
if __name__ == '__main__':
    e = Emu('v'); e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc08_play.bin'), 'rb').read()); W = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v); acc = {}; last = None
    n = np.zeros((1400, 800), int); see = {}
    for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1500):
        W(0x14D4, 256); W(0x14FE, 256); k = f % 1000; e.step((['UP'] if k < 420 else ['DOWN'] if k < 900 else []) + (['RIGHT'] if f // 150 % 2 == 0 else ['LEFT']))
        if f < 60 or f % 6: continue
        r = bytes(e.ram()[0x7E0000]); G = guns(r)
        if len(G) != 2: continue
        st = e.save(); im, _, R = bgmap(st, 0)[:3]; pos = (R['h'] % 512, R['v'] % 256); gy, gx = G[0]
        v = im[(np.arange(9, 216) + pos[1] + 1) % im.shape[0]][:, (np.arange(4, 252) + pos[0]) % im.shape[1]]; see[f] = (gx, gy, v)
    # 1 点ごとに、いちばん多く見えた色を取る（砲の位置と面の送りが 1 f ずれた時の写しを落とす）
    code = np.zeros((len(see), 1400, 800), np.int32) - 1
    for i, (gx, gy, v) in enumerate(see.values()):
        c = np.where(v[..., 3] > 0, (v[..., 0].astype(int) << 16) + (v[..., 1].astype(int) << 8) + v[..., 2] + 1, 0); y, x = C[1] + 9 - gy, C[0] + 4 - gx
        if y < 0 or x < 0 or y + 207 > 1400 or x + 248 > 800: continue
        code[i, y:y + 207, x:x + 248] = c
    out = np.zeros((1400, 800, 4), np.uint8)
    for y, x in np.argwhere((code >= 0).any(0)):
        c = Counter(q for q in code[:, y, x].tolist() if q >= 0).most_common(1)[0][0]
        if c: out[y, x] = ((c - 1) >> 16, (c - 1) >> 8 & 255, (c - 1) & 255, 255)
    out[C[1] + next(y for y in range(200, 400) if (out[C[1] + y, C[0] + 1, :3] == 224).all()):] = 0   # 噴射の柱（白い絵のくり返し）から下は落とす
    ys, xs = np.nonzero(out[..., 3]); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    print('写し', len(see), '大きさ', x1 - x0, y1 - y0, '上の砲の点（絵の左上から）', C[0] - x0, C[1] - y0, '下の砲との差', {(b[1] - a[1], b[0] - a[0]) for a, b in [G]})
    Image.fromarray(out[y0:y1, x0:x1]).save(os.path.join(ROOT, 'sprites', 'scene8', 'shuttle.png'), optimize=True)
