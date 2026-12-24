"""検証 551：レイノス2 の任務の始めの状態から、物 9〜18（味方）と 81〜112（敵）の枠が埋まる f と、画面のまん中（$0602F954・$F958 の上の語、px）を出す（実）。python3 l2firstally.py 任務 [f]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; N = int(sys.argv[2]) if len(sys.argv) > 2 else 300
u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); H = lambda n: u(W.OT + 120 * n + 4)
W.load('l2_begin_m%s.st' % sys.argv[1]); p = {n: H(n) for n in range(9, 113)}
xy = lambda n: tuple(W.s16(e.peek16(W.OT + 120 * n + o)) // 16 for o in (32, 34))
print('始めから', ['%d:%08X' % (n, p[n]) for n in p if p[n] and (n < 19 or n > 80)], '数え', u(0x06018A00) & 0xFFFF)
c = 0
for f in range(N):
    e.step([])
    for n in p:
        h = H(n)
        if h != p[n]:
            if not p[n] and (n < 19 or n > 80) and c < 14: c += 1; print('f%d 物 %d %08X %s 自機 (%d, %d) 目の点 (%d, %d)' % (f + 1, n, h, xy(n), e.peek16(0x060189FC) // 16, e.peek16(0x06018A00) // 16, e.peek16(0x06018A16) // 16, e.peek16(0x06018A18) // 16))
            p[n] = h
W.load('l2_begin_m%s.st' % sys.argv[1]); o = []
for f in range(6): o.append('f%d 目の点 (%.1f, %.1f) 中心 (%d, %d)' % (f, W.s16(e.peek16(0x06018A16)) / 16, W.s16(e.peek16(0x06018A18)) / 16, u(0x0602F954) >> 4, u(0x0602F958) >> 4)); e.step([])
print('読みこんだ所から', ' / '.join(o))
