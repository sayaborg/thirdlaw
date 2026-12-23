# レイノス2：味方の銃は、的がいなくなると前へ戻るか（検証 429 章）
#  使い方：python3 romtools/scratch/verify/l2allyarm.py 状態名 任務 [f 数 600]
#  味方の処理（tools/l2kinds.py の r25・r26・r32・r33 の番地）で始まった物を探し、的（r10＋24）の有る・無いと、ねらい（r10＋18 か＋20）・銃の向き（r11＋12）を、的の有る無しが替わった前後で書く
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W
e = W.e; st, M = sys.argv[1], int(sys.argv[2]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 600
STEP = {'r25': {5: 0x60A6444, 6: None}, 'r26': {2: 0x60AA060}, 'r32': {6: 0x60AC770}, 'r33': {5: 0x60A8348}}   # 的を探す段（r10＋28）
O = lambda n: 0x06018824 + 120 * n; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s = lambda v: v - 65536 if v > 32767 else v; g = lambda a: s(e.peek16(a))
W.load(st + '.st'); last = {}; hist = {}
for f in range(N):
    e.step([])
    for n in range(4, 24):
        b = O(n)
        if L(b + 4) < 0x06090000: continue
        r10 = b - 36; tg = L(r10 + 24); gs = L(r10 + 28); row = (f, '的' if 0x06018000 < tg < 0x06020000 else '無', '%05X' % (gs & 0xFFFFF), g(r10 + 18), g(r10 + 20), g(b + 8 + 12))
        h = hist.setdefault(n, []); h.append(row)
        if len(h) > 1 and h[-1][1] != h[-2][1]: last[n] = f
        if n in last and f - last[n] in (0, 1, 5, 20, 60): print('物', n, '処理 %07X' % L(b + 4), 'f 的 銃の段 ＋18 ＋20 向き', row, flush=True)
for n, h in hist.items(): print('物', n, '始め', h[0], '終わり', h[-1])
