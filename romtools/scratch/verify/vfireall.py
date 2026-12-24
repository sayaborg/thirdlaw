# ヴァルケン：自機の武器を撃つ間に生まれた物を全部、[f, 処理, ＋10 の表, 自機からの横, 縦] で並べる（検証 555。処理を指定する vfirefx.py と違い、落とし物が無い）。使い方：python3 -W ignore vfireall.py 武器 レベル 撃つ f 数 [全部の f 数]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
import valken_shots as V
k, lv, H = map(int, sys.argv[1:4]); N = int(sys.argv[4]) if len(sys.argv) > 4 else 100; e = Emu('v'); step = V.arm(e, k, lv); old = {}; O = {}
for f in range(N):
    step(['Y'] if f < H else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x1286, 0x3A):
        h = W(s) if W(s + 2) & 0xFF7F == 0x8203 & 0xFF7F or W(s + 2) == 0x8283 else 0
        if h and (old.get(s, (0,))[0] != h or W(s + 0x12) < old[s][1] and h in (0x9DF0, 0x9E2B)): O.setdefault(h, []).append((f, '%04X' % W(s + 0x10), S(s + 0x22) - S(0x14EC), S(s + 0x26) - S(0x14F0)))
        old[s] = (h, W(s + 0x12))
for h, v in sorted(O.items()): print('  %04X' % h, len(v), v[:9])
