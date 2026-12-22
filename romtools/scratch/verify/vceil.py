# ヴァルケン：自機を天井側の坂（値の 0x20）と、ふつうの全部つまるますの下から押し上げ、止まった高さを式の面（vtile.surf）と比べる（検証 325 章）
# 使い方：python3 romtools/scratch/verify/vceil.py 状態 場面(16進2桁) [横のますの始め 終わり]    カメラの中に見えているますだけ試す
import sys, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
import numpy as np, vtile
e = Emu('v'); st = open(sys.argv[1], 'rb').read(); A = np.load('assets/original/romdata/scenes/scene_%s_attr.npy' % sys.argv[2])
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
e.load(st); e.step([]); cx, cy = r(0x1C0), r(0x1C2); print('カメラ', cx, cy); n = 0
for c in range(cx // 16 + 2, cx // 16 + 14):
    for t in range(max(0, cy // 16), cy // 16 + 12):
        v = int(A[t, c])
        if v < 0x80 or v & 15 in (0, 1, 2) or not (v & 0x20 or v & 15 >= 8) or t + 5 >= A.shape[0] or any(A[t + i, c + d] for i in range(1, 6) for d in (-1, 0, 1)): continue
        for dx in (3, 8, 12):
            e.load(st); e.step([]); x = c * 16 + dx; y = t * 16 + 62; tr = []
            for f in range(40):
                W(0x14D4, 256)
                if f == 0: W(0x14EC, x - r(0x1C0)); W(0x14F0, y - r(0x1C2)); [W(0x14E2 + i, 0) for i in (0, 2, 4)]
                W(0x14E8, -5 & 0xFFFF) if f < 36 else None
                e.step([]); tr.append((r(0x14EC) + r(0x1C0), r(0x14F0) + r(0x1C2)))
            if '-v' in sys.argv: print(tr[::2])
            X, Y = min(tr, key=lambda p: p[1]); s = vtile.surf(v); c2 = X // 16; s2 = 15 if s == 'full' else s[X % 16] if c2 == c else None
            print('ます', (c, t), '%02X' % v, '横', X, '止まった縦', Y, '面の下の端', None if s2 is None else t * 16 + s2, '差', None if s2 is None else Y - (t * 16 + s2)); n += 1
print('試した数', n)
