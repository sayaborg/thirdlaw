"""レイノス 2 面目：味方の艦（$4AB6）の位置と速さを、右へ歩きながら並べる。使い方：python3 lyescort.py 止まる所（画面の送り。0 は止まらない） 測る f"""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[2])]
from leynos_watch import *
want, N = int(sys.argv[1]), int(sys.argv[2]); e = emu(); e.load(open(D + 'st_auto2_EA4A.bin', 'rb').read()); e.run(1); b = bot_right(shoot=True); s16 = lambda v: v - 65536 * (v > 32767); go = 1; n = 0
s32 = lambda m, a: s16(w16(m, a)) + w16(m, a + 2) / 65536
for f in range(N):
    m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); c = w16(m, 0xF096), w16(m, 0xF098)
    if want and c[0] >= want: go = 0
    for a in SLOTS:
        if w16(m, a) == 0x4AB6 and (n % 60 == 0 or n < 3): print(f, '送り', c, '画面', s16(w16(m, a + 12)), s16(w16(m, a + 8)), '速', round(s32(m, a + 0x1E), 3), round(s32(m, a + 0x22), 3), '耐', m[a+0x14] if 0 else w16(m, a + 0x14) >> 8, w16(m, a+0x1A))
        n += w16(m, a) == 0x4AB6
    e.step(b(f, m) if go else [])
