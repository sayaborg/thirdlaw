"""検証 326：レイノス2 の動きの共通の道具を呼ぶ所を、任務ごとの主記憶の写しから全部拾い、渡す値を書く（プ）。
  python3 l2movescan.py 道具の番地（16進） 写し.bin …     値は 10 進の生の数（速さは 1/16 px/f）。段は、その所を含む処理の入口の見込み（写しの中で番地として書かれている直前の所）"""
import sys, struct
from collections import defaultdict
s8 = lambda v: v - 256 if v > 127 else v
s16 = lambda v: v - 65536 if v > 32767 else v
T = int(sys.argv[1], 16); rows = defaultdict(list)
for p in sys.argv[2:]:
    m = open(p, 'rb').read(); W = lambda a: struct.unpack_from('>H', m, a)[0]; D = lambda a: struct.unpack_from('>I', m, a)[0]
    heads = sorted({D(a) - 0x06000000 for a in range(0xA0000, 0xB8000, 4) if 0x060A0000 <= D(a) < 0x060B8000 and not D(a) & 1})
    for a in range(0xA0000, 0xB8000, 2):
        w = W(a)
        if w >> 12 != 0xD or D(((a + 4) & ~3) + (w & 255) * 4) != T: continue
        r = {}
        for b in list(range(a - 40, a, 2)) + [a + 2, a + 4]:
            v = W(b); n = v >> 8 & 15
            if b < a and v == 0x000B or v == 0x400B and b < a - 2: r = {}; continue   # 前の処理の終わり・前の呼び出し
            if v >> 12 == 0xE: r[n] = s8(v & 255)
            elif v >> 12 == 9 and b + 4 + (v & 255) * 2 + 2 <= len(m): r[n] = s16(W(b + 4 + (v & 255) * 2))
            elif v >> 12 == 0xD: r[n] = 'L%X' % D(((b + 4) & ~3) + (v & 255) * 4)
            elif v >> 8 == 0x85: r[0] = 'r%d+%d' % (v >> 4 & 15, (v & 15) * 2)
            elif v >> 8 == 0x84: r[0] = 'b r%d+%d' % (v >> 4 & 15, v & 15)
            elif v & 0xF00F == 0x6003: r[n] = r.get(v >> 4 & 15, 'r%d' % (v >> 4 & 15))
        r.pop(14, None); h = max([x for x in heads if x <= a], default=0)
        rows[('%08X' % (0x06000000 + h), tuple(sorted(r.items())))].append(p.split('/')[-1][3:4] + ':%05X' % a)
for (h, r), w in sorted(rows.items(), key=lambda q: q[1]): print(' '.join(w), '段', h, ' '.join('r%d=%s' % x for x in r))
