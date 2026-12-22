"""検証 355：レイノス 3 面目の味方の艦（$49AE）の耐久（＋$14）と段の数え（＋$1A）を、画面の中か外（$6CD2 と同じ箱）と一緒に、変わった f だけ出す。 python3 lyship3.py f"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
F = int(sys.argv[1]); e = emu(); e.load(open(D + 'st_stage3_play.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); T = {}; C = {}
for f in range(F):
    w(0xB044, HP); w(0xF0BC, 0); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB3A0, 0x2C):
        if w16(m, a) != 0x49AE: continue
        x, y = s32(m, a + 12), s32(m, a + 8); o = not (-96 <= x < 416 and -48 <= y < 224); v = (int(m[a + 0x14]), w16(m, a + 0x1A))
        if a in T and T[a] != v: C.setdefault((a, '外' if o else '中'), []).append((f, *v))
        T[a] = v
print('面の f', w16(m, 0x8076), '$B750', w16(m, 0xB750))
for k, l in sorted(C.items()): print('枠 %X %s' % k, len(l), '回', l[:14])
print({'%X' % a: v for a, v in T.items()})
