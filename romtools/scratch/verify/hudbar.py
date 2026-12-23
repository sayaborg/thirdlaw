# ヴァルケン・レイノス：耐久の棒の長さと点滅を、耐久を書きかえながら画面で測る（検証 412 章）。使い方：python3 -W ignore romtools/scratch/verify/hudbar.py v|l 状態
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
g, st = sys.argv[1:3]
if g == 'v':
    from emu import Emu; e = Emu('v'); D = 'assets/original/romdata/states/'; put = lambda h: e.data.memory.assign(0x7E14D4, '<u2', h); box = (slice(12, 18), slice(86, 154)); HP = (256, 252, 200, 129, 128, 66, 65, 64, 63, 32, 4, 1)
else:
    from leynos_watch import emu, D; e = emu(); put = lambda h: e.data.memory.assign(0xFFB044, '|u1', h); box = (slice(199, 203), slice(14, 84)); HP = (16, 15, 12, 8, 6, 5, 4, 3, 2, 1)
S = open(D + st + '.bin', 'rb').read()
for h in HP:
    e.load(S); q = []
    for f in range(100):
        put(h); e.step([])
        if f >= 40: a = np.array(e.em.get_screen())[box].astype(int); q.append(int(((a[..., 0] > 150) & (a[..., 2] < 90)).sum(0).__ge__(3).sum()))
    ch = [i for i in range(1, 60) if q[i] != q[i - 1]]; print('耐久', h, '棒の点の列', sorted(set(q)), '変わる f の間', [b - a for a, b in zip(ch, ch[1:])][:8])
