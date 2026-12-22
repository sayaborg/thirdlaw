"""検証 346：レイノスで、物の耐久（枠 ＋$14）を「0 以下か」以外に読む所（プ）。命令の形で ROM を総当たりし、前後を書く。"""
import sys, struct; sys.path[:0] = ['romtools']
import emu
p = emu.ROM['l'] if isinstance(emu.ROM, dict) else emu.ROM
r = open(p, 'rb').read(); W = lambda a: struct.unpack_from('>H', r, a)[0]
for a in range(0x200, min(len(r), 0x40000) - 8, 2):
    w = W(a)
    if (w & 0xFFF8) == 0x0C68 and W(a + 4) == 0x14: print('%05X cmpi.w #%d,(14,A%d)' % (a, W(a + 2), w & 7), 'つぎ %04X' % W(a + 6))
    elif (w & 0xF1F8) == 0x3028 and W(a + 2) == 0x14: print('%05X move.w (14,A%d),D%d' % (a, w & 7, w >> 9 & 7), 'つぎ', ' '.join('%04X' % W(a + 4 + 2 * i) for i in range(6)))
    elif (w & 0xF1F8) == 0xB068 and W(a + 2) == 0x14: print('%05X cmp.w (14,A%d),D%d' % (a, w & 7, w >> 9 & 7), 'つぎ %04X' % W(a + 4))
    elif (w & 0xFFF8) == 0x4A68 and W(a + 2) == 0x14 and (W(a + 4) >> 8) not in (0x6B, 0x6A, 0x6F, 0x6E, 0x67, 0x66): print('%05X tst.w (14,A%d)' % (a, w & 7), 'つぎ %04X' % W(a + 4))
