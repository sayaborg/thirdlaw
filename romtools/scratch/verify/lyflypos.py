"""検証 351：飛ぶ敵 $576A の出る高さと 1 f ごとの動き。 python3 lyflypos.py 状態 f"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read()); T = {}; prev = {}; Y = []; n = 0
for f in range(F):
    e.data.memory.assign(0xFFF0BC, '>u2', 0x1000); e.step([]); m = mem(e); c = (w16(m, 0xF096), w16(m, 0xF098))
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = w16(m, a)
        if h == 0x576A and prev.get(a) != h: T[a] = [f, []]; Y.append(int(s32(m, a + 8)))
        if h == 0x576A and a in T: T[a][1].append((round(s32(m, a + 0xC), 1), round(s32(m, a + 8), 1), round(s32(m, a + 0x1E), 2), round(s32(m, a + 0x22), 2), c))
        if h and h != 0x576A: e.data.memory.assign(0xFF0000 + a, '>u2', 0); h = 0
        if a in T and h != 0x576A:
            q = T.pop(a); n += 1
            if n < 5: print(S, '出', q[0], '長さ', len(q[1]), [q[1][i] for i in (0, 1, 2, 5, 15, 40, 80, 120) if i < len(q[1])])
        prev[a] = h
print(S, '数', len(Y), '高さ', min(Y), '〜', max(Y))
