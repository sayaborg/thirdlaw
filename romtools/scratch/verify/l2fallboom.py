# レイノス2：敵の耐久を 0 にして、その物の枠の処理・位置・絵の番地（＋32 の列）と、新しく出た爆発（$06036938 の始めの f）の、物からのずれを並べる（検証 402 章）
#  使い方：python3 -W ignore romtools/scratch/verify/l2fallboom.py 状態 [f 数] [倒す数]
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); D = 'assets/original/romdata/states/leynos2/'; N = int((sys.argv + ['', '220'])[2]) if len(sys.argv) > 2 else 220; K = int(sys.argv[3]) if len(sys.argv) > 3 else 3
def P(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s16 = lambda v: v - 65536 if v > 32767 else v
A = [0x06018824 + 120 * n for n in range(9, 300)]; FOE = A[72:104]; done = set()
e.load(gzip.open(D + sys.argv[1] + '.st.gz').read()); e.run(1)
pos = lambda a: (s16(e.peek16(a + 0x20)) / 16, s16(e.peek16(a + 0x22)) / 16)
for r in range(K):
    t = None
    for f in range(600):
        P(0x060189A8, 700); e.step([])
        for a in FOE:
            h = L(a + 4)
            if 0x060A0000 <= h < 0x060C0000 and 0 < e.peek16(a + 0x1C) < 0x4000 and h not in done and e.peek16(a + 0x26) >= 0x2000: t = a; break
        if t: break
    if not t: print('倒す物が無い'); break
    if abs(pos(t)[0] - 1024) > 280 or abs(pos(t)[1] - 1024) > 160: P(t + 0x20, 0x4000 + 60 * 16); P(t + 0x22, 0x4000 - 40 * 16); e.step([])   # 画面（中心 1024,1024）の外なら中へ置く
    h = L(t + 4); done.add(h); print('処理 %08X 耐久 %d 位置' % (h, e.peek16(t + 0x1C)), pos(t)); P(t + 0x1C, 0); old = {b: L(b + 4) for b in A}; o = []; ph = h; out = []
    for f in range(N):
        P(0x060189A8, 700); e.step([]); q = L(t + 4); x, y = pos(t)
        if q != ph: o.append('%d:→%08X (%.0f,%.0f)' % (f, q, x, y)); ph = q
        if f % 20 == 0 and 0x06034E00 <= q < 0x06035000: o.append('%d:位置(%.0f,%.0f) 絵%X' % (f, x, y, L(t + 0x58)))
        for b in A:
            v = L(b + 4)
            if v != old[b] and v in (0x06036938, 0x06036F58, 0x06036C70) and old[b] not in (0x06036938, 0x06036C70): bx, by = pos(b); out.append('%d:%X(%+.0f,%+.0f)' % (f, v & 0xFFFFF, bx - x, by - y))
            old[b] = v
        if q == 0: break
    print('   物：', ' '.join(o)); print('   爆発：', ' '.join(out)[:700], flush=True)
