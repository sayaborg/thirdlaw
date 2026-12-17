"""検証 189：レイノス 8c の 2 回目の一騎打ちの相手（$5240 → $52A2 → $52DC）を、8c の道（leynos_verify の nav）で進んで探し、
動き出したら耐久を負にして、文 $DA1A が替わる f を出す（159 章のプを実で）。 python3 lyrival2nav.py [f数]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_verify import nav
from leynos_watch import emu, mem, w16, D, SLOTS
N = int(sys.argv[1]) if len(sys.argv) > 1 else 9000
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1)
bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))
r32 = lambda m, a: (w16(m, a) << 16) | w16(m, a + 2)
slot = None; killed = None; txt = None; seen = False
m = mem(e)
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    e.step(bot(f, m)); m = mem(e)
    if not seen and any(w16(m, a) == 0x5240 for a in SLOTS): seen = True; print(f, '$5240 が出た')
    if slot is None:
        for a in SLOTS:
            if w16(m, a) == 0x52A2: slot = a; print(f, '動き出した 枠 %X 耐久 ＋14 = %d' % (a, m[a + 0x14])); break
    elif killed is None and w16(m, slot) == 0x52A2 and m[slot + 0x14] < 128:
        e.data.memory.assign(0xFF0000 + slot + 0x14, '|u1', 0xFF); killed = f; print(f, '耐久を負に')
    t = r32(m, 0xDA1A)
    if t != txt: print(f, '文 $DA1A = %X' % t, '相手の処理 %X' % (w16(m, slot) if slot else 0), '' if killed is None else '倒してから %d f' % (f - killed)); txt = t
    if killed is not None and w16(m, slot) not in (0x52A2, 0x52DC):
        print(f, '相手が消えた（処理 %X）' % w16(m, slot), '倒してから', f - killed, 'f')
        for g in range(120):
            e.step([]); m = mem(e); t = r32(m, 0xDA1A)
            if t != txt: print(f + g + 1, '文 $DA1A = %X' % t, '倒してから %d f' % (f + g + 1 - killed)); txt = t
        break
