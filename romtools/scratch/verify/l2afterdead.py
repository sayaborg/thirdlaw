"""検証 570：レイノス2 の敵（枠 81〜112）を、処理ごとに 1 度だけ耐久 −1 にして、倒れたあとの処理・箱の表（＋4C）・傷を受けない印（＋0D のビット 7）の替わりを書く。
 python3 l2afterdead.py 進める f 分け 何番目"""
import sys, glob, os; sys.path[:0] = ['romtools']
from saturn_emu import Sat
N, M, K = map(int, sys.argv[1:4]); e = Sat(); e.run(2); w = e.peek16; L = lambda a: w(a) << 16 | w(a + 2); OT = 0x06018824; done = set()
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def box(a):
    p = L(a + 0x4C)
    return '空' if not 0x06000000 <= p < 0x06100000 or w(p) == 0xFFFF else '%08X' % p
for p in sorted(glob.glob('/home/claude/rom/saturn_save/l2_*.st'))[K::M]:
    B = open(p, 'rb').read(); e.load(B); e.run(1); st = os.path.basename(p)[3:-3]
    for t in range(4):
        sv = e.save()
        for n in range(81, 113):
            a = OT + 120 * n; h = L(a + 4)
            if not 0x06030000 <= h < 0x060C0000 or h in done or not 0 < w(a + 0x1C) < 0x8000: continue
            done.add(h); e.load(sv); W16(a + 0x1C, 0xFFFF); log = []; b0 = box(a)
            for f in range(N):
                W16(0x060189A8, 700); e.step([]); v = (L(a + 4), box(a), e.peek8(a + 0x0D) >> 7)
                if not log or log[-1][1] != v: log.append((f, v))
                if not v[0]: break
            print(st, '%08X' % h, '箱', b0, '｜', ' '.join('%d:%s/%s/%d' % (f, '%08X' % q if q else '消', '同' if b == b0 else b, i) for f, (q, b, i) in log[:8]), flush=True)
        e.load(sv); e.run(60)
