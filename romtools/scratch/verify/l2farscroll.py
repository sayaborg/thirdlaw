# レイノス2：遠くの景色（NBG0）の送りの値を、地形の面（RBG0 の回す表の位置）と並べて記録し、割合を出す（検証 410 章）
#  割合の表は主記憶 $0602F980 の 4 バイト。途中で変わるかも見る。送りの値は VDP2 の 0x70〜0x76（11 ビット＋小数）、地形の面の位置は回す表の ＋44・＋48（画面の左上）
# 使い方：python3 romtools/scratch/verify/l2farscroll.py 状態[,状態…] [組の数]
import sys, gzip, struct; sys.path[:0] = ['romtools']
import numpy as np
from saturn_emu import Sat
from leynos2_vdp2 import regs
from leynos2_vdp1 import parse
N = int(sys.argv[2]) if len(sys.argv) > 2 else 24; e = Sat(); e.run(2)
un = lambda v, m: np.unwrap(np.array(v) * 2 * np.pi / m) * m / 2 / np.pi
for st in sys.argv[1].split(','):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read()); e.run(2); q = []; rate = set()
    for f in range(N * 6):
        for _ in range(5): e.step((['RIGHT'] if f % 48 < 32 else ['LEFT']) + (['B'] if f % 16 < 10 else []) + (['UP'] if f % 40 < 15 else []))
        rate.add(tuple(e.peek8(0x0602F980 + i) for i in range(4))); b = bytes(e.save()); r = regs(b); by = parse(b)[1].byteswap().tobytes(); a = ((int(r[0xBC // 2]) & 7) << 16 | int(r[0xBE // 2]) & 0xFFFE) * 2
        mx, my, kx = [struct.unpack_from('>i', by, (a + o) & 0x7FFFF)[0] / 65536 for o in (0x44, 0x48, 0x4C)]; g = lambda o: (int(r[o // 2]) & 0x7FF) + (int(r[o // 2 + 1]) >> 8) / 256; q.append((mx, my, kx, g(0x70), g(0x74), int(r[0x78 // 2]) & 7, int(r[0xF8 // 2])))
    Q = np.array(q); print(st, '割合の表', sorted(rate), '地形の倍率', sorted({round(v, 3) for v in Q[:, 2]})[:4], '遠景の縮め', sorted({int(v) for v in Q[:, 5]}), '優先', sorted({'%04X' % int(v) for v in Q[:, 6]}))
    for nm, x, y in (('横', 0, 3), ('縦', 1, 4)):
        a, v = Q[:, x], un(Q[:, y], 2048)
        if np.ptp(a) < 6: print('  ', nm, '地形が動かない（遠景の幅 %.1f）' % np.ptp(v)); continue
        A = np.stack([a, np.arange(len(a)) * 5, np.ones(len(a))], 1); s = np.linalg.lstsq(A, v, rcond=None)[0]; print('  ', nm, '地形 %.0f〜%.0f' % (a.min(), a.max()), '遠景の幅 %.0f' % np.ptp(v), '［地形の割合, 時計の割合, 足す px］', [round(float(i), 4) for i in s], '残り最大 %.1f' % abs(v - A @ s).max())
