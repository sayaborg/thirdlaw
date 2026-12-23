# ヴァルケン 場面 6 の跳ぶ敵：＋34（$82:D3E2）は噴射の絵の番号で、高さには効かないことを見る（検証 429 章）
# 使い方：python3 romtools/scratch/verify/vflamelen.py [毎 f ＋34 に書く値。無ければ書かない]
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'original', 'romdata', 'states')
V = int(sys.argv[1]) if len(sys.argv) > 1 else None
e = Emu('v'); e.load(open(os.path.join(D, 'st_s6_late.bin'), 'rb').read())
R = lambda: e.ram()[0x7E0000]
r = lambda a: int(R()[a]) | int(R()[a + 1]) << 8
s = lambda v: v - 65536 if v > 32767 else v
path = {}; seen = {}
for f in range(1500):
    for b in range(0x1578, 0x1E00, 0x3A):
        if r(b) in (0xD381, 0xD348) and V is not None: e.data.memory.assign(0x7E0000 + b + 0x34, '<u2', V)
    e.step([])
    for b in range(0x1578, 0x1E00, 0x3A):
        if r(b) in (0xD381, 0xD348): path.setdefault(b, []).append((f, s(r(b + 0x26)), r(b + 0x34), s(r(b + 0x1A))))
for b, p in path.items():   # 続いた f ごとに 1 回の飛びとする
    fl = [[p[0]]]
    for a, q in zip(p, p[1:]): fl.append([q]) if q[0] != a[0] + 1 else fl[-1].append(q)
    for q in fl: print('物 %04X 始め f %d 長さ %d f 縦の最小 %d（始め %d） 縦の列の和 %d' % (b, q[0][0], len(q), min(x[1] for x in q), q[0][1], sum(x[1] for x in q)), '＋34 の値', sorted({x[2] for x in q}))
