# レイノスの実機：難しさごとに、新しく出た敵の数と、同時にいる敵の数を数える（検証 643 章。試作は lygradefoes_proto.js）。使い方：python3 lygradefoes.py 状態 [f 数 2700]
#  難しさの表 46 バイトを主記憶へ写し（$1FAD6 と同じ）、出やすさは表の 4 段目を毎 f 置く。自機は動かさず、傷を受けない
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); st = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2700; ROM = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
RATE = 0xF0BC
for g, a in enumerate((0x1FB10, 0x1FB3E, 0x1FB6C)):
    e.load(open(D + st + '.bin', 'rb').read()); e.step([]); B = ROM[a:a + 46]; new = collections.Counter(); P = {}; live = []
    for f in range(N):
        for i in range(14): e.data.memory.assign(0xFF0000 + 0xF0C0 + i, '|u1', B[i])
        for i in range(32): e.data.memory.assign(0xFF0000 + 0xF0D0 + i, '|u1', B[14 + i])
        e.data.memory.assign(0xFF0000 + RATE, '>u2', B[6] << 8 | B[7]); e.data.memory.assign(0xFFB044, '|u1', 16); e.step([]); m = mem(e); n = 0
        for s in range(0xB3A0, 0xB558, 0x2C):
            h = w16(m, s) & 0xFFFF; n += h != 0
            if h and not P.get(s): new['%X' % h] += 1
            P[s] = h
        live.append(n)
    print(st, ('NORMAL', 'HARD', 'HYPER')[g], '出た数', sum(new.values()), '同時の数 平均 %.1f 最大 %d' % (sum(live) / N, max(live)), dict(new.most_common(8)), flush=True)
