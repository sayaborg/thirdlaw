# レイノス2：盾を構えた時（R）に頼まれる効果音の番号を、押した f からの f で出す（検証 418 章）。使い方：python3 -W ignore romtools/scratch/verify/l2guardsnd.py [状態 …]
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2)
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for st in sys.argv[1:] or ('l2_m1_play', 'l2_begin_m1'):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(90); O = {True: [], False: []}
    for f in range(400):
        P16(0x060189A8, 160); on = f % 100 < 50
        for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)
        e.step(['R'] if on else [])
        for c in range(8):
            v = e.peek16(0x06004DB4 + 4 * c)
            if v != 0x28: O[on].append((f % 50, '%02X' % v))
    print(st, '押している間', O[True], '離している間', O[False])
