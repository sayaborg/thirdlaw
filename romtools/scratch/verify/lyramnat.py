"""検証 355：レイノス 2 面目を右へ進み、自然に出た体当たりの機体（$4F08・$4F40）の道すじと、消えた f の前後の味方の艦（枠 $B1BC）を見る。 python3 lyramnat.py f"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
F = int(sys.argv[1]); e = emu(); e.load(open(D + 'st_stage2_play.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); A = None; b = 0; last = ''; lc = 0; stuck = 0; end = None
for f in range(F):
    w(0xB044, HP); k = ['RIGHT'] + (['B'] if f % 120 < 60 else [])
    if w16(m, 0x8076) == 0: k = ['A'] if f % 8 < 4 else []
    e.step(k); m = mem(e); cam = w16(m, 0x8058)
    if f % 600 == 0: print('f', f, 'カメラ', cam, w16(m, 0xF098), '自機', s32(m, 0xB03C), s32(m, 0xB038), flush=True)
    for a in range(0xB3A0, 0xB558, 0x2C):
        if A is None and w16(m, a) == 0x4F08: A, b = a, f; print('出た f', f, 'カメラ', cam)
    if A:
        h = w16(m, A); s = '%X 横 %.0f 縦 %.0f 耐久 %d 種類 %d 印28 %X 艦 %X 横 %.0f 縦 %.0f 艦の印 %X カメラ %d' % (h, s32(m, A + 12), s32(m, A + 8), m[A + 0x14], m[A + 0x15], w16(m, A + 0x28), w16(m, 0xB1BC), s32(m, 0xB1C8), s32(m, 0xB1C4), w16(m, 0xB1E2), cam)
        if (f - b) % 20 == 0 or h not in (0x4F08, 0x4F40): print(f - b, s)
        if h not in (0x4F08, 0x4F40):
            end = end or f
            if f > end + 2: break
