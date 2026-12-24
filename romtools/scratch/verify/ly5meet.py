# レイノス 5 面目：立っている味方（$4298）に触れたとみなす所（処理が $4332 に替わる時の、自機と味方の横・縦の差）。検証 597 章。使い方：python3 ly5meet.py
import sys, os; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
e = emu(); e.em.set_state(open(os.path.join(D, 'st_stage5_play.bin'), 'rb').read())
for f in range(1500):
    m = mem(e); A = [a for a in range(0xB030, 0xB1E8, 0x2C) if w16(m, a) in (0x4298, 0x4332)]
    if A:
        a = A[0]; h, dx, dy = w16(m, a), s16(w16(m, 0xB03C)) - s16(w16(m, a + 12)), s16(w16(m, 0xB038)) - s16(w16(m, a + 8))
        if f % 100 == 0 or h == 0x4332: print(f, '%04X' % h, '自機 − 味方 横', dx, '縦', dy, '味方の地図の横', s16(w16(m, a + 12)) + w16(m, 0xF096))
        if h == 0x4332: break
    e.step(['RIGHT'] + (['C', 'B'] if f % 80 < 30 else []))
