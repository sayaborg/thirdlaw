"""検証 351：レイノスで乱数（$8872。種 $805E）を引く所を全部拾い、あとの命令を並べる。 python3 lyrandscan.py [N]"""
import sys, capstone, struct, re
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); N = int(sys.argv[1]) if len(sys.argv) > 1 else 9
md = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_M68K_000); H = []
for a in range(0x200, 0x20000, 2):
    w, x = struct.unpack('>Hh', r[a:a + 4])
    if w == 0x6100 and a + 2 + x == 0x8872 or w in (0x4EB8, 0x4EF8) and x & 0xFFFF == 0x8872 or w == 0x4EBA and a + 2 + x == 0x8872: H.append((a, 4))
    elif w >> 8 == 0x61 and w & 255 and a + 2 + struct.unpack('b', r[a + 1:a + 2])[0] == 0x8872: H.append((a, 2))
    elif w == 0x4EB9 and r[a + 2:a + 6] == b'\0\0\x88\x72': H.append((a, 6))
print('引く所', len(H))
for a, n in H:
    o = []
    for i in md.disasm(r[a + n:a + n + 80], a + n):
        o.append((i.mnemonic + ' ' + i.op_str).replace('.w', '').replace(' #', '#'))
        if len(o) >= N or i.mnemonic in ('rts', 'jmp'): break
    print('%X' % a, '‖', ' | '.join(o))
