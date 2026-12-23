# ヴァルケン：自機の武器を撃った時に出る物を、処理ごとに [f, 絵の語, 自機からの横, 縦 px] で並べる（検証 391 章）。使い方：python3 -W ignore … 武器（0 VULCAN〜4 NAPALM） レベル 撃つ f 数 処理の番地,…
#  自機からの縦は、画面の揺れの分だけ動いて見える。止まっている物（9DF0 など）との差で読む
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
import valken_shots as V
k, lv, H = map(int, sys.argv[1:4]); T = [int(x, 16) for x in sys.argv[4].split(',')]; e = Emu('v'); step = V.arm(e, k, lv); L = {}
for f in range(100):
    step(['Y'] if f < H else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    for s in range(0x600, 0x1A00, 2):
        if W(s + 2) == 0x8283 and W(s) in T: L.setdefault((W(s), s), []).append((f, '%04X' % W(s + 6), S(s + 0x22) - S(0x14EC), S(s + 0x26) - S(0x14F0)))
for (h, s), v in sorted(L.items()): print('処理 %04X 枠 %04X' % (h, s), len(v), 'f', v[:40])
