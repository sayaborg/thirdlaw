"""検証 342：レイノス2 の敵の処理で、自機との差（考える処理では r8＝横・r9＝縦に入って来る。1/16 px）を定数と比べる所と、共通の「自機が箱の中か」$06032A74（r0＝横・r1＝縦）を呼ぶ所を拾う（プ）。
 python3 l2range.py 写し1.bin …   同じ形が複数の任務にあれば 1 行にまとめる。値は px"""
import sys, struct, collections
B = 0x06000000; sg = lambda v: v - 65536 if v > 32767 else v
R = collections.defaultdict(list)
for k, fn in enumerate(sys.argv[1:], 1):
    m = open(fn, 'rb').read(); W = lambda a: struct.unpack_from('>H', m, a - B)[0]; L = lambda a: struct.unpack_from('>I', m, a - B)[0]
    pc = lambda a, v: sg(W(a + 4 + (v & 255) * 2)); im = lambda v: (v & 255) - 256 * (v >> 7 & 1)
    # 形 2：自機の位置 @(24／26, r) を r＝$06018994 から読み、物の @(24／26,r11) との差を定数と比べる
    for a in list(range(0x06020000, 0x06038000, 2)) + list(range(0x060A0000, 0x060AFF00, 2)):
        v = W(a)
        if v >> 12 != 0xD or L(((a + 4) & ~3) + (v & 255) * 4) != 0x06018994: continue
        c = {}; o = []; ax = ''
        for q in range(a - 20, a + 100, 2):
            u = W(q); h, d, t = u >> 12, u >> 8 & 15, u >> 4 & 15
            if h == 9: c[d] = pc(q, u)
            elif h == 0xE: c[d] = im(u)
            elif h == 0xD: c[d] = None
            elif u & 0xFF0F == 0x850C: ax = '横'; c[0] = None
            elif u & 0xFF0F == 0x850D: ax = '縦'; c[0] = None
            elif h == 6: c[d] = c.get(t) if u & 15 == 3 else None
            elif q >= a and h == 3 and u & 15 in (2, 3, 6, 7) and ax:
                x = c.get(t) if c.get(t) is not None else c.get(d)
                o.append('%s %s' % (ax, '?' if x is None else x / 16))
            elif q >= a and h == 7 and ax: o.append('＋%g' % (im(u) / 16))
            elif u == 0x000B and q > a: break
        if any('.' in x and not x.startswith('＋') for x in o): R['位置 ' + ' / '.join(o)].append((k if a > 0x060A0000 else 0, a))
    a = 0x060A0000
    while a < 0x060AFF00:
        v = W(a); a += 2
        if v & 0xF0FF == 0x400B:                        # jsr @rn
            n = v >> 8 & 15; c = {}
            for q in range(a - 2 - 24, a + 2, 2):
                u = W(q); h, d = u >> 12, u >> 8 & 15
                if h == 9: c[d] = pc(q, u)
                elif h == 0xE: c[d] = im(u)
                elif h == 0xD: c[d] = L(((q + 4) & ~3) + (u & 255) * 4)
            if c.get(n) == 0x06032A74: R['箱の中か 横 %s 縦 %s' % tuple(x / 16 if isinstance(x, int) else '?' for x in (c.get(0), c.get(1)))].append((k, a - 2))
        if v & 0xF0FF in (0x6083, 0x6093, 0x608B, 0x609B) or v & 0xF0FF in (0x4011, 0x4015) and v >> 8 & 15 in (8, 9):
            ax = '横' if v & 0xF0FF in (0x6083, 0x608B) or v >> 8 & 15 == 8 and v >> 12 == 4 else '縦'
            c = {}; o = []; regs = {v >> 8 & 15} if v >> 12 == 6 else {v >> 8 & 15}
            for q in range(a - 14, a + 26, 2):
                u = W(q); h, d, s = u >> 12, u >> 8 & 15, u >> 4 & 15
                if h == 9: c[d] = pc(q, u)
                elif h == 0xE: c[d] = im(u)
                elif q >= a and h == 3 and u & 15 in (2, 3, 6, 7) and (d in regs) != (s in regs):
                    x = c.get(s if d in regs else d)
                    if x is not None: o.append(x / 16)
                elif q >= a and h == 7 and d in regs: o.append('＋%g' % (im(u) / 16))
                elif u == 0x000B: break
            if any(isinstance(x, float) and x for x in o): R['差 %s %s' % (ax, o)].append((k, a - 2))
for o, l in sorted(R.items(), key=lambda t: t[1][0]): print(' '.join('%d:%04X' % (k, x & 0xFFFF) for k, x in sorted(set(l)))[:70], '|', o)
print(len(R))
