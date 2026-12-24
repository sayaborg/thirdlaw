# レイノス2：同じ道具（bsr・jsr @rn の先）に、呼ぶ直前（遅れて実行される 1 命令を含む）の mov #即値／mov.w・mov.l の定数で r4〜r7 に渡す値を、呼ぶ所ごとに並べる（検証 598 章）。
#  使い方：python3 l2callargs.py 写し.bin ［道具の番地 …］（番地を書くと全部の呼ぶ所、無ければ、小さい数の値が 2 つ以上ある道具の一覧）
import sys, collections
b = open(sys.argv[1], 'rb').read(); B = 0x06000000; W = lambda i: b[i] << 8 | b[i + 1]; L = lambda i: W(i) << 16 | W(i + 2)
s8 = lambda v: v - 256 if v & 128 else v; s16 = lambda v: v - 65536 if v & 32768 else v
def const(i):
    w = W(i); n = w >> 8 & 15
    if w >> 12 == 0xE: return n, s8(w & 255)
    if w >> 12 == 9: j = i + 4 + (w & 255) * 2; return n, s16(W(j)) if j + 1 < len(b) else None
    if w >> 12 == 0xD: j = (i & ~3) + 4 + (w & 255) * 4; return n, L(j) if j + 3 < len(b) else None
C = collections.defaultdict(list)
for i in range(0x20000, 0xC0000, 2):
    w = W(i); t = None
    if w >> 12 == 0xB: d = w & 0xFFF; t = i + 4 + (d - 4096 if d > 2047 else d) * 2
    elif w & 0xF0FF == 0x400B:
        n = w >> 8 & 15
        for j in range(i - 2, i - 40, -2):
            c = const(j)
            if c and c[0] == n: t = c[1] - B if isinstance(c[1], int) and B <= c[1] < B + 0x100000 else None; break
    if t is None or not 0x20000 <= t < 0xC0000 or t & 1: continue
    A = {}
    for j in [i + 2] + list(range(i - 2, i - 24, -2)):
        w2 = W(j)
        if j != i + 2 and (w2 & 0xF0FF in (0x400B, 0x402B) or w2 >> 12 in (0xA, 0xB) or w2 == 0x000B or w2 >> 8 in (0x89, 0x8B, 0x8D, 0x8F)): break
        c = const(j)
        if c and 4 <= c[0] <= 7 and c[0] not in A: A[c[0]] = c[1]
        elif not c and 4 <= (w2 >> 8 & 15) <= 7 and w2 >> 12 in (3, 6, 7, 0, 5, 8) and (w2 >> 8 & 15) not in A: A[w2 >> 8 & 15] = None
    C[t].append((i, A))
F = lambda v: '?' if v is None else '%X' % v if v > 0xFFFF else str(v)
only = [int(x, 16) & 0xFFFFF for x in sys.argv[2:]]
for t, l in sorted(C.items(), key=lambda q: -len(q[1])):
    if only:
        if t in only: print('0%X' % (B + t), len(l)); [print('  0%X' % (B + i), ' '.join('r%d=%s' % (k, F(v)) for k, v in sorted(A.items()))) for i, A in l]
        continue
    V = {k: sorted({A[k] for _, A in l if A.get(k) is not None and abs(A[k]) < 65536}) for k in (4, 5, 6, 7)}
    if len(l) >= 2 and not 0x50000 <= t < 0x70000 and any(len(v) > 1 for v in V.values()): print('0%X' % (B + t), len(l), ' '.join('r%d:%s' % (k, ','.join(map(str, v[:12]))) for k, v in V.items() if len(v) > 1))
