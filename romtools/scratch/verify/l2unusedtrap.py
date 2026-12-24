"""検証 555：レイノス2 で「使われない」と書いた番地の全部に、わな（自分へ飛ぶ命令。554 章）を書き、その任務の状態を全部、でたらめな操作で流す（実）。止まったら番地を 1 つずつ仕掛けてどれかを出す。
 python3 l2unusedtrap.py 番地[,…] f の数 状態[,…]"""
import sys, random, zlib; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; AA = [int(x, 16) for x in sys.argv[1].split(',')]; N = int(sys.argv[2])
def go(st, L):
    W.load(st + '.st'); same = 1
    for a in L:
        for i, v in enumerate((0xAF, 0xFE, 0, 9)): e.poke8(a + i, v)
    R = random.Random(7); q = None; s = 0; ks = []
    for f in range(N):
        if f % 20 == 0: ks = [R.choice(['RIGHT', 'RIGHT', 'LEFT', 'UP', 'DOWN'])] + [b for b in ('B', 'A', 'X', 'Y', 'R', 'R2') if R.random() < .3]
        e.poke8(0x060189A8, 0x27); e.poke8(0x060189A9, 0x10)
        e.step(ks if f % 20 < 16 else []); r = zlib.crc32(e.ram()[0x100000:0x120000]); s = s + 1 if r == q else 0; q = r
        if s >= 20: return f - 20
for st in sys.argv[3].split(','):
    try: h = go(st, AA)
    except Exception as x: print(st, '読めない', x); continue
    if h is None: print(st, '通らない', N, 'f', flush=True); continue
    b = go(st, []); 
    if b == h: print(st, 'わな無しでも f%d に止まる' % h, flush=True); continue
    print(st, 'f%d に止まった' % h, [('%X' % a, f) for a in AA if (f := go(st, [a])) is not None and f != b], flush=True)
