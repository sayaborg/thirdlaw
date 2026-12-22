"""検証 344：レイノスの敵を、種類（処理の番地）ごとに、自機をその物の右・左 80 px に置き続けて、向き（＋7 ビット 0、1＝右）・動き・弾の側を実機で数える。
 python3 lysides2.py 状態 [f]  まで右へ歩いて物を探し（1 つの物につき、右に置く回と左に置く回。物は一番近い物から順に種類ごとに 1 つ）"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
E = emu(); B = open(D + sys.argv[1] + '.bin', 'rb').read(); F = int(sys.argv[2]) if len(sys.argv) > 2 else 260
G = int(sys.argv[3]) if len(sys.argv) > 3 else 1500
walk = lambda f: ['RIGHT'] + (['C'] if f % 60 < 25 else [])
S = [a for a in range(0xB3A0, 0xB710, 0x2C)]
def put(a, v):
    v &= 0xFFFF; E.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v)
def x(m, a): return s32(m, a + 0xC)
def y(m, a): return s32(m, a + 8)
def go(want, sd):
    """want の種類が出るまで進め、出たら側 sd に自機を置く"""
    E.load(B); n = tow = to = aw = 0; mv = 0; cur = None; prev = {}
    for f in range(F + G):
        m = mem(E); E.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100)   # 自機の耐久
        if cur is None:
            c = [a for a in S if w16(m, a) == want and 0 < x(m, a) < 320 and 0 < y(m, a) < 224]
            if c: cur = c[0]
        if cur:
            if w16(m, cur) != want or n >= F: break
            X = max(4, min(316, x(m, cur) + sd * 80)); put(0xB03C, int(X)); put(0xB038, int(y(m, cur))); n += 1; d = x(m, 0xB030) - x(m, cur)
            tow += (m[cur + 7] & 1) == (sd > 0); ox = x(m, cur)
        E.step([] if cur else walk(f)); m = mem(E)
        if cur and w16(m, cur) == want:
            mv += (x(m, cur) - ox) * sd
            for a in range(0xB1E8, 0xB3A0, 0x2C):
                h = w16(m, a)
                if h and not prev.get(a):
                    v = s32(m, a + 0x1E)
                    if abs(x(m, a) - x(m, cur)) < 70 and v: to, aw = to + (v * sd > 0), aw + (v * sd < 0)
        prev = {a: w16(m, a) for a in range(0xB1E8, 0xB3A0, 0x2C)}
    return n, tow, round(mv / max(1, n), 2), to, aw
E.load(B); seen = collections.OrderedDict()
for f in range(G):
    E.step(walk(f)); m = mem(E); E.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100)
    for a in S:
        h = w16(m, a)
        if h and 0 < x(m, a) < 320 and 0 < y(m, a) < 224: seen[h] = seen.get(h, 0) + 1
for h, k in seen.items():
    if k < 25: continue
    r = [go(h, sd) for sd in (1, -1)]
    print(sys.argv[1], '%04X' % h, ' | '.join('%s：%d f 向き %d%% 動き %+.2f 弾 %d／%d' % (q, n, 100 * t // max(1, n), v, to, aw) for q, (n, t, v, to, aw) in zip(('自機が右', '自機が左'), r)), flush=True)
