# ヴァルケン場面 8 の護衛の左右の返し（＋0E）と絵の番号（＋2C）を、自機との横の差と並べる（検証 480 章。395.1 の訂正）。使い方：python3 romtools/scratch/verify/v8escface.py 状態
import sys, os, struct, collections; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); C = collections.Counter(); W = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
for f in range(2400):
    W(0x14D4, 256); W(0x14FE, 256); e.step(['RIGHT'] if f % 240 < 120 else ['LEFT']); r = bytes(e.ram()[0x7E0000]); g = lambda a: struct.unpack_from('<H', r, a)[0]
    for b in range(0x1578, 0x17F6, 0x3A):
        if 0xB9D0 <= g(b) < 0xBA61: d = (g(0x14EC) - g(b + 0x22) + 0x8000) % 65536 - 0x8000; C[('自機が左' if d < 0 else '自機が右', '差 0〜31' if abs(d) < 32 else '32〜63' if abs(d) < 64 else '64〜', '＋0E %04X' % g(b + 0x0E), '＋2C %d' % g(b + 0x2C))] += 1
for k, n in sorted(C.items()): print(n, *k)
