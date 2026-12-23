# 自機に触れたか・自機の耐久を書く所を ROM から全部数える（検証 480 章）。使い方：python3 romtools/scratch/verify/touchcallers.py v|l
# v：$14D4（自機の耐久）を書く STA・DEC、$82:84F4 を呼ぶ JSR・JSL、枠の幅で自機（$14CA）を引く所。l：$4D7E・$4DDA を呼ぶ所と $B044 を書く所。番地だけを出す
import re, sys, struct
if sys.argv[1] == 'v':
    r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
    ad = lambda o: '%02X:%04X' % (0x80 + (o >> 15), (o & 0x7FFF) | 0x8000)
    P = {'STA $14D4': b'\x8d\xd4\x14', 'DEC $14D4': b'\xce\xd4\x14', 'STZ $14D4': b'\x9c\xd4\x14', 'LDA $14D4': b'\xad\xd4\x14', 'STA $14E4': b'\x8d\xe4\x14', 'STA $14E8': b'\x8d\xe8\x14', 'JSL $8284F4': b'\x22\xf4\x84\x82', 'LDX #$14CA': b'\xa2\xca\x14', 'LDY #$14CA': b'\xa0\xca\x14'}
    for n, p in P.items(): print(n, [ad(m.start()) for m in re.finditer(re.escape(p), r[:0x38000])])
else:
    r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
    for t in (0x4D7E, 0x4DDA, 0x4D1C, 0x4D10):
        L = []
        for o in range(0, 0x10000, 2):
            w = struct.unpack_from('>H', r, o)[0]
            if w in (0x4EB8, 0x4EF8) and struct.unpack_from('>H', r, o + 2)[0] == t: L.append(o)
            elif w in (0x4EB9, 0x4EF9) and struct.unpack_from('>I', r, o + 2)[0] == t: L.append(o)
            elif w & 0xFE00 == 0x6000:
                d = w & 0xFF; q = o + 2 + (struct.unpack_from('>h', r, o + 2)[0] if d == 0 else d - 256 * (d > 127))
                if q == t: L.append(o)
        print('$%04X' % t, len(L), ['%04X' % x for x in L])
    print('$B044 を番地で持つ命令', ['%04X' % (o - 2) for o in range(2, 0x10000, 2) if struct.unpack_from('>H', r, o)[0] == 0xB044])
