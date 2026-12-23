# ヴァルケン場面 14 のエースを、決めた f に倒した時の縦の速さと位置（検証 454 章）。使い方：python3 v14fall.py [倒す f …]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st = open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read(); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]
for K in map(int, sys.argv[1:] or ['5', '120', '200']):
    e.load(st); o = []; talk = None; t0 = 0
    for f in range(K + 400):
        m = bytes(e.ram()[0x7E0000]); T = 0x1578; e.data.memory.assign(0x7E14D4, '<u2', 400)
        if f == K: e.data.memory.assign(0x7E1578 + 0xA, '<u2', 0xFFFF)
        v = W(m, T + 0x1E) + U(m, T + 0x1C) / 65536; y = W(m, T + 0x26) + W(m, 0x19CE); g = f - K
        if g in (-1, 0, 1, 2, 3, 10, 20, 40, 60, 100): o.append('%+d 縦%d 速さ%.2f 横速%d 処理%04X' % (g, y, v, W(m, T + 0x1A), U(m, T)))
        if g > 0 and W(m, 0x1B7A) and talk is None: talk = (g, y)
        e.step(['A'] if W(m, 0x1B7A) and f % 16 < 3 else [])
    print('倒す f', K, '会話', talk, '｜'.join(o))
