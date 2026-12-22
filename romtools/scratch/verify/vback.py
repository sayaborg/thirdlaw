# ヴァルケン：片面だけのます 8A（右へ）・8E（左へ）・8C（下へ）を、裏から入って抜けられるかを見る（検証 326 章）
# 使い方：python3 romtools/scratch/verify/vback.py 状態 場面(16進2桁)    カメラの中の、裏が空いているますを自動で探し、自機を裏から 2 px/f で押す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
e = Emu('v'); st = open(sys.argv[1], 'rb').read(); A = np.load('assets/original/romdata/scenes/scene_%s_attr.npy' % sys.argv[2]).astype(int)
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
e.load(st); e.step([]); cx, cy = r(0x1C0), r(0x1C2); print('カメラ', cx, cy)
D = {0x8A: (0, -1), 0x8E: (0, 1), 0x8C: (-1, 0)}
for t in range(max(3, cy // 16), min(A.shape[0] - 3, cy // 16 + 13)):
    for c in range(cx // 16 + 1, cx // 16 + 15):
        v = A[t, c] & 0x9F
        if v not in D: continue
        dr, dc = D[v]
        if any(A[t + dr * i, c + dc * i] >= 0x80 for i in (1, 2, 3)): continue
        e.load(st); e.step([]); x, y = c * 16 + 8 + dc * 40, t * 16 + 8 + dr * 40; tr = []
        for f in range(60):
            W(0x14D4, 256)
            if f == 0: W(0x14EC, x - r(0x1C0)); W(0x14F0, y - r(0x1C2)); [W(0x14E2 + i, 0) for i in (0, 2, 4, 6)]
            if f < 50: W(0x14E4, -2 * dc & 0xFFFF) if dc else W(0x14E8, 2)
            if dc: W(0x14E8, 0)
            e.step([]); tr.append((r(0x14EC) + r(0x1C0), r(0x14F0) + r(0x1C2)))
        print('%02X' % A[t, c], (c, t), 'ます', (c * 16, t * 16), '裏から', (x, y), tr[::6], tr[-1])
