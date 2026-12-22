"""検証 355：レイノスの物の処理が、耐久（＋$14）・操縦（＋$15）・箱（＋$10）・傷の側（＋$18）・速さ（＋$1E 横・＋$22 縦）にじかに書く定数を全部拾う。 python3 lyrewrite.py"""
import struct
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
W = lambda a: struct.unpack_from('>H', r, a)[0]; L = lambda a: struct.unpack_from('>i', r, a)[0]
N = {0x10: '箱', 0x14: '耐久', 0x15: '操縦', 0x18: '側', 0x1E: '横の速さ', 0x22: '縦の速さ', 0x26: '印26', 0x28: '印28', 0x2A: '数え2A'}
H = sorted({W(a + 2) for a in range(0x2000, 0xE000, 2) if W(a) in (0x30FC, 0x3CBC, 0x30BC) and 0x2000 <= W(a + 2) < 0xE000 and not W(a + 2) & 1})
own = lambda a: max((h for h in H if h <= a), default=0)
for a in range(0x2000, 0xE000, 2):
    w = W(a)
    if w == 0x1D7C and W(a + 4) in N: print('%X（処理 %X）%s ← %d' % (a, own(a), N[W(a + 4)], r[a + 3]))
    elif w == 0x3D7C and W(a + 4) in N: print('%X（処理 %X）%s ← 語 %X' % (a, own(a), N[W(a + 4)], W(a + 2)))
    elif w == 0x2D7C and W(a + 6) in N: print('%X（処理 %X）%s ← %.4f' % (a, own(a), N[W(a + 6)], L(a + 2) / 65536))
