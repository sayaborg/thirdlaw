"""検証 586：レイノス2 の「点と倒した量を足す処理」$06032764 を呼ぶ所を、任務ごとの写し（/tmp/l2wram1〜7.bin）から全部拾い、渡す点 r1・量 r2 と、直前に見る欄を出す。
文書と types.json の行が、呼ぶ所を全部持つかを見る。 python3 l2killcalls.py [任務]"""
import sys, struct, subprocess
B = 0x06000000; T = 0x06032764
for m in ([int(sys.argv[1])] if len(sys.argv) > 1 else range(1, 8)):
    d = open('/tmp/l2wram%d.bin' % m, 'rb').read(); W = lambda a: struct.unpack_from('>H', d, a - B)[0]; L = lambda a: struct.unpack_from('>I', d, a - B)[0]; out = []
    for a in range(B, B + len(d) - 2, 2):
        o = W(a)
        if o >> 12 != 0xD: continue
        p = (a & ~3) + 4 + (o & 255) * 4
        if p + 4 > B + len(d) or L(p) != T: continue
        rn = (o >> 8) & 15; at = next((x for x in range(a, a + 16, 2) if W(x) in (0x400B | rn << 8, 0x402B | rn << 8)), None); v = {}
        for x in list(range(a - 24, a, 2)) + list(range(a, (at or a) + 4, 2)):
            q = W(x); n = (q >> 8) & 15
            if q >> 12 == 0xE: v[n] = (q & 255) - (256 if q & 128 else 0)
            elif q >> 12 == 9: s = W(x + 4 + (q & 255) * 2); v[n] = s - (65536 if s & 32768 else 0)
            elif q >> 12 == 0xD: v[n] = '$%08X' % L((x & ~3) + 4 + (q & 255) * 4)
            elif q & 0xF00F in (0x6000, 0x6001, 0x6002, 0x6003, 0x000C, 0x000D, 0x6004, 0x6005, 0x6006, 0x600D, 0x600C): v[n] = '読む値'
        out.append('%08X 点 %s 量 %s' % (a, v.get(1), v.get(2)))
    print('任務', m, len(out)); print('  ' + '\n  '.join(out))
