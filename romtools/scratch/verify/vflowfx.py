# ヴァルケン：背景が勝手に流れる場面で、飾りの枠（$088E〜$1008）の物が画面の上を動く速さ（中央値 px/f）を処理ごとに出す（検証 595 章）。使い方：python3 vflowfx.py 状態 ［f 数］
#  own ＝ 物が自分で持つ速さ（＋18〜＋1F）の中央値。画面の上の速さ − own ＝ 背景の流れ、なら、背景といっしょに流れている
import sys, collections, statistics as st; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); n = int(sys.argv[2]) if len(sys.argv) > 2 else 600
e.em.set_state(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read())
s16 = lambda v: v - 65536 if v & 0x8000 else v
C = collections.defaultdict(list); old = {}; bg = []
for f in range(n):
    e.data.memory.assign(0x7E14D4, '|u1', 200)
    e.step((['Y'] if f % 8 < 6 else []) + (['B'] if f % 90 < 40 else []) + (['RIGHT'] if f // 60 % 2 else ['LEFT']))
    r = e.ram()[0x7E0000]; W = lambda a: int(r[a]) | int(r[a + 1]) << 8; S = lambda a: s16(W(a))
    bg.append((-S(0x199C), -S(0x199E))); new = {}
    for a in range(0x088E, 0x1008, 0x3A):
        h, k = W(a), W(a + 0x28)
        if h < 0x8A00: continue
        new[a] = (h, S(a + 0x22), S(a + 0x26), W(a + 0x12))
        if a in old and old[a][0] == h:
            d = (new[a][1] - old[a][1], new[a][2] - old[a][2])
            if abs(d[0]) < 20 and abs(d[1]) < 20: C[h].append(d + (S(a + 0x1A) + W(a + 0x18) / 65536, S(a + 0x1E) + W(a + 0x1C) / 65536))
    old = new
M = lambda l, i: sum(x[i] for x in l) / len(l)
print(sys.argv[1], '背景の流れ 横 %.2f 縦 %.2f' % (M(bg, 0), M(bg, 1)))
for h, l in sorted(C.items()):
    if len(l) > 30: print('  %04X %5d  画面の上 %6.2f %6.2f  own %6.2f %6.2f  差 %6.2f %6.2f' % (h, len(l), *(M(l, i) for i in range(4)), M(l, 0) - M(l, 2), M(l, 1) - M(l, 3)))
