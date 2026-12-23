# ヴァルケン：上か下を押し続けた時の、自機の画面の縦の限り（$14F0）と、やられたか（検証 525 章。$198A を場面ごとに）。使い方：python3 -W ignore romtools/scratch/verify/vedgey.py 状態…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
for st in sys.argv[1:]:
    o = []
    for key in (['UP'], ['DOWN']):
        for side in ([], ['LEFT'], ['RIGHT']):
            e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); y = []; dead = ''; h = set(); cam = 0
            for f in range(int(__import__("os").environ.get("N", 420))):
                e.data.memory.assign(0x7E14D4, '<u2', 250); e.step(key + side + (['B'] if key == ['UP'] and f % 40 < 30 else [])); m = bytes(e.ram()[0x7E0000]); S = lambda a: struct.unpack_from('<h', m, a)[0]
                if S(0x14D4) <= 0: dead = ' f%d にやられた 縦 %d' % (f, S(0x14F0)); break
                y.append(S(0x14F0)); h.add('%04X' % (S(0x14CA) & 65535)); cam = S(0x1BE)
            o.append('%s 縦 %d〜%d 終わり %d カメラ縦 %d%s' % ('+'.join(key + side), min(y), max(y), y[-1], cam, dead))
    print(st, '場面 %d 下の限り %d 重さ %X' % (S(0x19D0), S(0x198A), S(0x1958) & 65535), sorted(h)[:4]); [print('   ', q) for q in o]
