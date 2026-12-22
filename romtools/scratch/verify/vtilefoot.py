# ヴァルケン：自機を置いて落とし（または跳ばせ）、止まった足の高さと、その列の面（vtile.surf）を比べる（検証 317 章）
# 使い方：python3 romtools/scratch/verify/vtilefoot.py 状態 場面(16進2桁) [横,縦[,キー][,v縦の速さ]] …   引数が無ければ今の所だけ出す。横・縦は地図の px（自機の中心）
import sys, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
import numpy as np, vtile
e = Emu('v'); st = open(sys.argv[1], 'rb').read(); e.load(st); A = np.load('assets/original/romdata/scenes/scene_%s_attr.npy' % sys.argv[2])
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
pos = lambda: (r(0x14EC) + r(0x1C0), r(0x14F0) + r(0x1C2))
e.step([]); print('今', pos(), 'カメラ', r(0x1C0), r(0x1C2), '体の半分', r(0x14DA), '場面', r(0x19D0))
for a in sys.argv[3:]:
    q = a.split(','); x, y = int(q[0]), int(q[1]); key = [k for k in q[2:] if k[0] != 'v']; vy = [int(k[1:]) for k in q[2:] if k[0] == 'v']; e.load(st); e.step([]); tr = []
    for f in range(150):
        W(0x14D4, 256)
        if f < 2: W(0x14EC, x - r(0x1C0)); W(0x14F0, y - r(0x1C2)); [W(0x14E2 + i, 0) for i in (0, 2, 4, 6)]
        if f == 2 and vy: W(0x14E8, vy[0])   # 縦の速さ（整数の部）。下から上へ通す時に使う
        e.step(key if f > 40 and f < 90 else [])
        tr.append(pos())
    X, Y = tr[-1]; foot = Y + r(0x14DA); c = X // 16; col = [(t * 16 + (s if isinstance(s, int) else 0), '%02X' % A[t, c]) for t in range(A.shape[0]) for s in [vtile.surf(int(A[t, c])) if A[t, c] else None] if s is not None for s in [s[X % 16] if isinstance(s, list) else s]]
    print(a, '止まった中心', (X, Y), '足', foot, 'いちばん近い面', min(col, key=lambda t: abs(t[0] - foot)) if col else None, '縦の跡', [p[1] for p in tr[:60:4]])
