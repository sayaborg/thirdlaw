# ヴァルケン：取り出した場面の地形（scene_XX_attr.npy）と絵（scene_XX.png）を、実機の主記憶の地図と画面で確かめる（検証 318 章）
#  地図は $7F2B92（番号の下 8 ビット）・$7F1312（9 ビット目）・$7F1112（番号→属性）。横のます数は $1A40×16
# 使い方：python3 romtools/scratch/verify/vmapcheck.py 状態 [状態 …]
import sys, struct, os; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
from PIL import Image
S = 'assets/original/romdata/scenes/'; e = Emu('v')
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
    for _ in range(4): e.step([])
    m = e.ram(); r = lambda a: struct.unpack_from('<h', m[0x7E0000], a)[0]
    big = m[0x7E0000]; big = bytes(big) if len(big) > 0x10000 else bytes(big) + bytes(m[0x7F0000]); sc = r(0x19D0); f = S + 'scene_%02x' % sc
    if not os.path.exists(f + '_attr.npy'): print(st, '場面', sc, '取り出しなし'); continue
    A = np.load(f + '_attr.npy'); H, Wd = A.shape; W = (r(0x1A40) & 255) * 16; n = W * H
    if W != Wd: print(st, '場面', sc, '幅', W, '取り出し', Wd); continue
    lo = np.frombuffer(big, np.uint8, n, 0x12B92).astype(int); bits = np.unpackbits(np.frombuffer(big, np.uint8, (n + 7) // 8, 0x11312))[:n].astype(int)
    t = np.frombuffer(big, np.uint8, 512, 0x11112)[lo | bits << 8].reshape(H, W); cx, cy = r(0x1C0), r(0x1C2); d = np.argwhere(t != A)
    g = np.array(Image.open(f + '.png').convert('RGBA')).astype(int); s = np.array(e.em.get_screen()).astype(int)[:, :, :3]; out = []
    for dy in range(-16, 17, 1):
        for dx in (-16, -8, 0, 8, 16):
            y0, x0 = cy + dy, cx + dx
            ys, xs = max(0, -y0), max(0, -x0); ye, xe = min(200, g.shape[0] - y0), min(256, g.shape[1] - x0)
            if ye - ys < 60 or xe - xs < 60: continue
            a = g[y0 + ys:y0 + ye, x0 + xs:x0 + xe]; o = a[:, :, 3] > 0
            if o.sum() > 400: out.append((round(float((np.abs(a[:, :, :3] - s[ys:ye, xs:xe]).max(2) < 28)[o].mean()), 3), dx, dy))
    out.sort(reverse=True); print(st, '場面', sc, '地形の違い', len(d), '/', n, d[:3].tolist(), 'カメラ', cx, cy, '絵', out[:1], '今のまま', [q for q in out if q[1:] == (0, 0)])
