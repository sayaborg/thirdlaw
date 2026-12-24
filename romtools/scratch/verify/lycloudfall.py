"""検証 574：レイノスで敵を倒した時の雲 3 つの、出た所（敵の位置から）と、f ごとの位置。床より下へ行くか。 python3 lycloudfall.py 状態 処理(16 進)"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import Emu, mem, w16, s16
st, h = sys.argv[1], int(sys.argv[2], 16); e = Emu('l'); e.load(open('assets/original/romdata/states/leynos/%s.bin' % st, 'rb').read()); A = e.data.memory; P = lambda m, s: (s16(w16(m, s + 0xC)), s16(w16(m, s + 8)))
for f in range(1500):
    A.assign(0xFFB044, '|u1', 9); e.step(['RIGHT']); m = mem(e)
    T = [s for s in range(0xB3A0, 0xB710, 0x2C) if w16(m, s) == h and 40 < P(m, s)[0] < 280 and 20 < P(m, s)[1] < 210]
    if T: break
s = T[0]; b = P(m, s); print('敵', b, '自機', P(m, 0xB030)); old = {q: w16(m, q) for q in range(0xA950, 0xB710, 0x2C)}; A.assign(0xFF0000 + s + 0x14, '|u1', 0xFF); C = {}
for f in range(40):
    A.assign(0xFFB044, '|u1', 9); e.step([]); m = mem(e)
    for q in range(0xA950, 0xB710, 0x2C):
        if w16(m, q) == 0x7A30 and old[q] != 0x7A30 or q in C and w16(m, q) == 0x7A30: C.setdefault(q, []).append((f, P(m, q)[0] - b[0], P(m, q)[1] - b[1], s16(w16(m, q + 0x22))))
for q, L in C.items():
    if len(L) > 15: print('%04X' % q, '箱の字', L[::4], '終わり', L[-1])
