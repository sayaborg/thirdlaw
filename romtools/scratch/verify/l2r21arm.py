# レイノス2 任務 6 の人型 R21（物 112）：銃の係の段（r10＋28）と、撃った物（弾 $06035374・誘導弾 $06036528）が出た f に並べて、背中側の筒（絵 $38E80）と腕の銃（絵 $38DC0）の角を 1 f ごとに出す。どちらが誘導弾の腕かを決める（検証 487 章）。使い方：python3 l2r21arm.py 横,縦（自機から px。40 f ごとに置き直す） f の数
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
X, Y = map(int, sys.argv[1].split(',')); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m6_37a4_go.st', 'rb').read()); e.run(1)
OT = 0x06018824; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); R = OT + 120 * 112; prev = {n: L(OT + 120 * n + 4) for n in range(4, 200)}; last = None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    if f % 40 == 0:
        for k, v in ((0x20, X), (0x22, Y)): v = 0x4000 + 16 * v; e.poke8(R + k, v >> 8); e.poke8(R + k + 1, v & 255)
    e.step([]); st = L(R - 36 + 28); born = []
    for n in prev:
        h = L(OT + 120 * n + 4)
        if h != prev[n] and h in (0x06036528, 0x06036454, 0x06035374, 0x0603523C): born.append('%08X' % h)
        prev[n] = h
    A = {}
    for c in cmds(parse(e.save())[0]):
        if c['src'] in (0x38E80, 0x38DC0) and c['colr'] >> 7 == 0x4A: p, q = c['xy'][:2]; A['%X' % c['src']] = round(math.degrees(math.atan2(q[1] - p[1], abs(q[0] - p[0]))))
    k = (st, tuple(sorted(A.items())))
    if born or last is None or st != last[0] or any(abs(A.get(x, 0) - dict(last[1]).get(x, 0)) > 3 for x in A): print(f, '係の段 %08X' % st, dict(sorted(A.items())), '出た', *born)
    last = k
