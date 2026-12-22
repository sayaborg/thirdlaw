"""検証 343：レイノス2 の砲の道具を呼ぶ所を全任務で拾う（プ）。$060332C4 範囲に収める（r2 下限・r3 上限）、$060332A4 目標へ回す（r2 量）、$06033254 銃口のずれを回す（直前に書く 2 語、1/16 px）。
 python3 l2gunscan.py 写し1.bin …   種類の入口（tools/l2kinds.py）の番地で、どの敵の処理の中かを添える"""
import sys, struct, collections
sys.path[:0] = ['tools']; import l2kinds
B = 0x06000000; sg = lambda v: v - 65536 if v > 32767 else v; T = {0x060332C4: '範囲', 0x060332A4: '回す', 0x06033254: '銃口'}
R = collections.defaultdict(list)
for k, fn in enumerate(sys.argv[1:], 1):
    m = open(fn, 'rb').read(); W = lambda a: struct.unpack_from('>H', m, a - B)[0]; L = lambda a: struct.unpack_from('>I', m, a - B)[0]
    kinds = sorted((int(v[k], 16), n) for n, v in l2kinds.KINDS.items() if k in v)
    for a in range(0x060A0000, 0x060AFF00, 2):
        v = W(a)
        if v & 0xF0FF != 0x400B: continue
        n = v >> 8 & 15; c = {}; wr = []
        for q in range(a - 44, a + 4, 2):
            u = W(q); h, d, t = u >> 12, u >> 8 & 15, u >> 4 & 15
            if h == 9: c[d] = sg(W(q + 4 + (u & 255) * 2))
            elif h == 0xE: c[d] = (u & 255) - 256 * (u >> 7 & 1)
            elif h == 0xD: c[d] = L(((q + 4) & ~3) + (u & 255) * 4)
            elif h == 6 and u & 15 == 3: c[d] = c.get(t)
            elif h == 8 and u >> 8 & 15 == 5: c[0] = '@%d(r%d)' % ((u & 15) * 2, t)
            elif h == 8 and u >> 8 & 15 == 4: c[0] = 'b@%d(r%d)' % (u & 15, t)
            elif h == 2 and u & 15 == 1: wr.append(c.get(t))
            elif u >> 8 == 0x81: wr.append(c.get(0))
        t = T.get(c.get(n))
        if not t: continue
        f = lambda x: x if not isinstance(x, int) or t != '銃口' else x / 16
        o = (t, tuple(str(f(x)) for x in ((c.get(2), c.get(3)) if t == '範囲' else (c.get(2),) if t == '回す' else wr[-2:])))
        e = [x for x in kinds if x[0] <= a]; e = e[-1] if e else (0x060A0000, '?')
        R[(e[1], a - e[0], o)].append((k, a & 0xFFFF))
for (n, d, o), l in sorted(R.items(), key=lambda t: (t[0][0], t[0][1])): print(n, '+%X' % d, o[0], ' '.join(o[1]), '|', ' '.join('%d:%04X' % x for x in l))
