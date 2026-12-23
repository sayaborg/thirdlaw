# レイノス 3 面目：大気の線より下で体から出る火の粉（$7A50）の出る所（検証 494 章。試作 537 の照らし）。使い方：python3 lyember.py
# 大気の線 $B732 を自機の 50 px 上に書き続け、粒が出た f と、自機の中心からの横・下 px を出す
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
e = emu(); e.load(open(D + 'st_stage3_play.bin', 'rb').read()); old = set(); sw = lambda m, a: s16(w16(m, a))
for f in range(400):
    e.data.memory.assign(0xFFB044, '|u1', 100); m = mem(e)
    if f >= 300: e.data.memory.assign(0xFFB732, '>i2', sw(m, 0xB038) + sw(m, 0xF098) - 50)
    e.step([]); m = mem(e); P = {a for a in range(0xA000, 0xB558, 2) if w16(m, a) == 0x7A50 and w16(m, a + 2)}
    for a in sorted(P - old): print('f', f, '自機から 横', sw(m, a + 12) - sw(m, 0xB03C), '下', sw(m, a + 8) - sw(m, 0xB038), '自機の ＋$17', int(m[0xB047]))
    old = P
