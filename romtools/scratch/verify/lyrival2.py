"""検証 159：レイノス 8c の 2 回目の一騎打ちの相手（処理 $5240 → $52A2 → $52DC）。
動き出した時の耐久（＋14 のバイト）と、倒れた時（＋14 が負）・消えた時に出す文 $DA1A の番地とフレーム（実）"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, D, SLOTS, visit
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1)
hk = visit(0x5240, dx=-150, dy=0); slot = None; txt = None; killed = None
def r32(m, a): return (w16(m, a) << 16) | w16(m, a + 2)
for f in range(6000):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    m = mem(e)
    if slot is None: hk(e, m, f)
    e.step([] if f % 60 else ['C']); m = mem(e)
    if slot is None:
        for a in SLOTS:
            if w16(m, a) == 0x52A2: slot = a; print(f, '動き出した 枠 %X' % a, '耐久 ＋14 =', m[a + 0x14] if hasattr(m, '__getitem__') else '?'); break
    elif killed is None and w16(m, slot) == 0x52A2 and f % 30 == 0:
        e.data.memory.assign(0xFF0000 + slot + 0x14, '|u1', 0xFF); killed = f; print(f, '耐久を負に')
    t = r32(m, 0xDA1A)
    if t != txt: print(f, '文 $DA1A = %X' % t, '相手の処理 %X' % (w16(m, slot) if slot else 0)); txt = t
    if killed is not None and w16(m, slot) not in (0x52A2, 0x52DC):
        print(f, '相手が消えた（処理 %X）' % w16(m, slot), '倒してから', f - killed, 'f'); break
