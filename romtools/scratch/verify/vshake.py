# ヴァルケン：画面のゆれ $19A6 に値を書き、カメラの出力 $199A（縦）と $1998 前後を毎 f 記録する。続けて、画面の絵が実際に縦へ動いた px も測る（検証 398 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vshake.py [状態 …]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
e = Emu('v'); s16 = lambda v: v - 65536 if v > 32767 else v
R = lambda: bytes(e.ram()[0x7E0000])
def w(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0001 + a, '|u1', v >> 8 & 255)
def dy(a, b):   # b は a を縦に何 px ずらした絵か（−4〜4 で一番合う所）
    a = a[40:200].astype(int); best = None
    for d in range(-4, 5):
        q = np.abs(b[40 + d:200 + d].astype(int) - a).mean()
        if best is None or q < best[0]: best = (q, d)
    return best[1]
for st in sys.argv[1:] or ('st_s3_corr', 'st_s3_k42', 'st_s3_room'):
    run = []
    for on in (0, 1):   # 同じ状態から 2 回進め、同じ f どうしを比べる（ゆれの分だけが差になる）
        e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); rows = []
        for f in range(30):
            if on and f == 4: w(0x19A6, 0x10)
            e.step([]); r = R(); g = lambda a: s16(r[a] | r[a + 1] << 8); rows.append((g(0x19A6), g(0x199A), g(0x19A8), np.array(e.em.get_screen())))
        run.append(rows)
    print(st, '$19A8', sorted({x[2] for x in run[1]}), '（残り, カメラ縦の差, 絵の縦のずれ）', [(b[0], b[1] - a[1], dy(a[3], b[3])) for a, b in zip(*run)])
