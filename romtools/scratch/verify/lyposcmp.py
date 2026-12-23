# レイノス：カメラ・自機・限りを直の値と比べる所と、限りへ直の値を書く所を ROM から拾う（検証 451 章）。cmpi.w #値,(番地).w と、move.w (番地).w,Dn のあとの cmpi.w #値,Dn
import struct, sys
R = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); W = lambda a: struct.unpack_from('>H', R, a)[0]
N = {int(k, 16): k for k in sys.argv[1].split(',')}; CC = {4: 'cc', 5: 'cs', 0xC: 'ge', 0xD: 'lt', 0xE: 'gt', 0xF: 'le', 2: 'hi', 3: 'ls', 6: 'ne', 7: 'eq', 0xA: 'pl', 0xB: 'mi'}
br = lambda a: next((CC.get(W(k) >> 8 & 15, '?') for k in range(a, a + 6, 2) if W(k) >> 12 == 6), '')
for a in range(0x400, 0x22000, 2):
    w = W(a)
    if w == 0x0C78 and W(a + 4) in N: print('%05X' % a, N[W(a + 4)], struct.unpack_from('>h', R, a + 2)[0], br(a + 6))
    if w & 0xF1FF == 0x3038 and W(a + 2) in N:
        d = w >> 9 & 7; s = ''
        for b in range(a + 4, a + 24, 2):
            if W(b) == 0x0C40 + d: print('%05X' % a, N[W(a + 2)] + s, struct.unpack_from('>h', R, b + 2)[0], br(b + 4)); break
            if W(b) == 0x0640 + d: s += '+%d' % W(b + 2)
            if W(b) == 0x0440 + d: s += '-%d' % W(b + 2)
    if w == 0x31FC and W(a + 4) in N: print('%05X' % a, '書く', N[W(a + 4)], '←', struct.unpack_from('>h', R, a + 2)[0])
