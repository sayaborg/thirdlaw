"""検証 353：レイノスの、ある処理の物の横・縦（画面 px）と自機の横を、出てから 60 f おきに並べる。 python3 lypath.py 状態 処理 f"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, H, F = sys.argv[1], [int(x, 16) for x in sys.argv[2].split(",")], int(sys.argv[3]); PX = int(sys.argv[4]) if len(sys.argv) > 4 else None   # PX：自機の横をここに固定
e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); T = {}
for f in range(F):
    w(0xF0BC, 0x200); w(0xB044, HP); PX is None or w(0xB03C, PX); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a)
        if h in H and a not in T: T[a] = [f, h, []]
        if a in T:
            if h == 0: q = T.pop(a); print(S, '%X' % q[1], '出た f', q[0], '寿命', f - q[0], ' '.join(q[2][:22]), '最後', q[3]); continue
            if (f - T[a][0]) % 60 == 0: T[a][2].append('%d/%d' % (s32(m, a + 12), s32(m, a + 8)))
            T[a][3:] = ['%d/%d 自機 %d/%d 耐久 %d' % (s32(m, a + 12), s32(m, a + 8), s32(m, 0xB03C), s32(m, 0xB038), m[a + 0x14])]
for q in T.values(): print('残り', '%X' % q[1], '出た f', q[0], ' '.join(q[2][:22]), q[3])
