"""検証 347：レイノスで、番地（引数、16 進）を bsr・jsr・bra・jmp で呼ぶ所（プ）。"""
import sys, struct
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); W = lambda a: struct.unpack_from('>H', r, a)[0]; S = lambda v: v - 65536 if v >= 32768 else v
for t in [int(x, 16) for x in sys.argv[1:]]:
    o = []
    for a in range(0x200, 0x20000, 2):
        w = W(a)
        if w in (0x6100, 0x6000) and a + 2 + S(W(a + 2)) == t: o.append(('bsr' if w == 0x6100 else 'bra') + ' %05X' % a)
        elif w >> 8 in (0x61, 0x60) and w & 255 and a + 2 + (w & 255) - (256 if w & 128 else 0) == t: o.append(('bsr.b' if w >> 8 == 0x61 else 'bra.b') + ' %05X' % a)
        elif w in (0x4EB8, 0x4EF8) and W(a + 2) == t or w in (0x4EB9, 0x4EF9) and W(a + 2) << 16 | W(a + 4) == t: o.append(('jsr' if w in (0x4EB8, 0x4EB9) else 'jmp') + ' %05X' % a)
    print('%05X' % t, o)
