# ヴァルケン 場面 17：床に着いたあと、画面の中を飛ぶ自機の速さと位置を測る（見直し 86 の 5 章）。使い方：python3 romtools/scratch/verify/v17fly.py（リポジトリの一番上で）
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc17_play.bin', 'rb').read())
W = lambda a: (lambda r: r[a] | r[a + 1] << 8)(e.ram()[0x7E0000]); sg = lambda v: v - 65536 if v > 32767 else v
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
P = lambda: (sg(W(0x14EC)), sg(W(0x14F0)), W(0x14D4), W(0x19CC), W(0x19CE))
for f in range(1200):
    e.step(['A'] if f % 30 < 3 else [])
    if W(0x14D4): poke(0x14D4, 256)
st = e.save()
VX = lambda: (round((sg(W(0x14E4)) * 65536 + W(0x14E2)) / 65536, 2), round((sg(W(0x14E8)) * 65536 + W(0x14E6)) / 65536, 2))
def seq(name, keys):
    e.load(st); o = []; f = 0
    for k, n in keys:
        for i in range(n):
            e.step(k); poke(0x14D4, 256); f += 1
            if f % 6 == 0: o.append('%d,%d v%s bg%d' % (P()[0] + P()[3], P()[1] + P()[4], VX(), W(0x1BE)))
    print(name); print('   ', ' | '.join(o))
seq('何もしない', [([], 60)])
seq('下 30 → 放す', [(['DOWN'], 30), ([], 42)]); seq('右 30 → 放す', [(['RIGHT'], 30), ([], 42)]); seq('上', [(['UP'], 72)]); seq('左上', [(['LEFT', 'UP'], 48)])
