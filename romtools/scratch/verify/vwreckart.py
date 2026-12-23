# ヴァルケン：壊れた時に地図の絵だけが変わる所を、実機で拾う。変わった区画の番号と、その所の画面の前後の差（色の違う画素の割合）を出す（検証 408 章）
# 使い方：python3 -W ignore romtools/scratch/verify/vwreckart.py f数 画面の置き場 状態…（画面は /tmp にだけ置く）
import sys, struct, os; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
from PIL import Image
S = 'assets/original/romdata/states/'; e = Emu('v'); N, OUT = int(sys.argv[1]), sys.argv[2]; os.makedirs(OUT, exist_ok=True)
def big():
    m = e.ram(); b = m[0x7E0000]; return bytes(b) if len(b) > 0x10000 else bytes(b) + bytes(m[0x7F0000])
w = lambda b, a: struct.unpack_from('<h', b, a)[0]; shot = lambda: Image.fromarray(np.array(e.em.get_screen())[:, :, :3].copy())
def tiles(b):
    W = b[0x1A40] * 16; n = 0x4000 - 0x4000 % W; lo = np.frombuffer(b, np.uint8, n, 0x12B92).astype(int); bit = np.unpackbits(np.frombuffer(b, np.uint8, (n + 7) // 8, 0x11312))[:n]; return (lo | bit.astype(int) << 8).reshape(-1, W)
for st in sys.argv[3:]:
    e.load(open(S + st + '.bin', 'rb').read()); e.step([]); b = big(); g = tiles(b); sc = w(b, 0x19D0); hp = w(b, 0x14D4); shot().save('%s/%s_a.png' % (OUT, st)); ch = {}
    for f in range(N):
        b = big(); e.data.memory.assign(0x7E14D4, '<i2', hp)
        if w(b, 0x19D0) != sc: break
        if f % 10 == 0 and f < 60:
            for a in range(0x1504, 0x1A00 - 0x3A, 0x3A):
                if w(b, a) and w(b, a + 0xA) > 0 and b[a + 2:a + 4] in (b'\x83\x82', b'\x83\x84', b'\x82\x82', b'\x85\x82'):
                    e.data.memory.assign(0x7E0000 + a + 0xA, '<i2', -1); print(st, 'f', f, '倒す %02X:%04X' % (b[a + 3], w(b, a) & 0xFFFF), '地図', w(b, a + 0x22) + w(b, 0x1C0), w(b, a + 0x26) + w(b, 0x1C2), '副', w(b, a + 0x16), '画面', w(b, a + 0x22), w(b, a + 0x26))
        e.step([]); n = tiles(big()); 
        for r, c in np.argwhere(n != g): ch[(int(c) * 16, int(r) * 16)] = (int(g[r, c]), int(n[r, c]), f)
        g = n
    b = big(); shot().save('%s/%s_b.png' % (OUT, st)); print(st, '場面', sc, '画面の左上', w(b, 0x1C0), w(b, 0x1C2), '変わったます', len(ch), sorted(ch.items())[:24])
