# レイノス2：罰点を足す処理 $06032748 を呼ぶ所を任務の主記憶ごとに全部拾い、持ち主の処理（前の RTS のあと）と足す量を並べ、任務 4 が任務 1・2 と同じ中身かをバイトで比べる（検証 372 章。プ）
import struct, sys
M = {n: open('/tmp/l2m%d.bin' % n, 'rb').read() for n in range(1, 8)}; W = lambda r, a: struct.unpack('>H', r[a:a + 2])[0]; L = lambda r, a: struct.unpack('>I', r[a:a + 4])[0]; T = 0x06032748
def sites(r):
    out = []
    for p in range(0, 0x100000 - 4, 4):
        if L(r, p) != T: continue
        for a in range(max(0, p - 1024), p, 2):      # mov.l @(disp,PC),Rn で引く所
            o = W(r, a)
            if o >> 12 == 0xD and ((a + 4) & ~3) + (o & 255) * 4 == p:
                n = o >> 8 & 15; j = next((b for b in range(a, a + 24, 2) if W(r, b) == 0x400B | n << 8), None); amt = None
                if j is not None:
                    for b in range(a - 12, j + 4, 2):
                        q = W(r, b)
                        if q >> 8 == 0xE1: amt = (q & 255) - (256 if q & 128 else 0)
                        if q >> 8 == 0x91: amt = W(r, b + 4 + (q & 255) * 2)
                e = a
                while e > 0 and W(r, e - 4) != 0x000B: e -= 2
                out.append((e, a, amt, p))
    return sorted(set(out))
S = {n: sites(M[n]) for n in M}
for n in M: print('任務', n, len(S[n]), ' '.join('%X@%X=%s' % (0x06000000 + e, 0x06000000 + a, m) for e, a, m, p in S[n]))
for n in (1, 2): 
    for e, a, m, p in S[4]:
        k = [x for x in S[n] if x[1] == a]; same = M[4][e:p + 4] == M[n][e:p + 4]; print('任務 4 の %X（量 %s）は任務 %d に' % (0x06000000 + a, m, n), 'ある' if k else '無い', 'バイトも同じ' if same else '中身がちがう')
