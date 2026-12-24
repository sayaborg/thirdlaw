"""検証 568：レイノス2 の敵・味方・仕掛けの枠（4〜15・81〜112）の、画面の中の物ごとに、撃たれた数え（＋0C）へ 9 を書いた時と書かない時の画面を引き、変わった点の数を出す（0 なら光らない）。
 python3 l2flashpix.py 番号 分ける数"""
import sys, glob, os; sys.path[:0] = ['romtools', 'tools']
import numpy as np
from saturn_emu import Sat
e = Sat(); e.run(2); OT = 0x06018824; w = e.peek16; L = lambda a: w(a) << 16 | w(a + 2); S = lambda v: v - 65536 if v > 32767 else v
P = '/home/claude/rom/saturn_save/'; N = [p for p in sorted(glob.glob(P + 'l2_*.st')) if any(k in p for k in ('_run_m', '_play_m', '_duel_', '_m4_', '_m5_', '_m6_', '_m2_', '_m1_', '_go_', '_boss_', '_mob'))]
N = N[int(sys.argv[1])::int(sys.argv[2])]; seen = {}
def alive(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
for p in N:
    B = open(p, 'rb').read(); m = os.path.basename(p)[3:-3]; e.load(B); e.run(4)
    if w(0x06018A58): continue
    px, py = S(w(OT + 360 + 0x20)), S(w(OT + 360 + 0x22))
    for n in list(range(4, 16)) + list(range(81, 113)):
        a = OT + 120 * n; h = L(a + 4)
        if not h or seen.get(h, 0) >= 2 or not 0 < w(a + 0x1C) < 32768: continue
        if abs(S(w(a + 0x20)) - px) > 140 * 16 or abs(S(w(a + 0x22)) - py) > 90 * 16: continue
        out = []
        for wr in (0, 1):
            e.load(B); e.run(4)
            if wr: e.poke8(a + 0xC, 9)
            I = []
            for f in range(10): alive(); e.step([]); I.append(np.array(e.img().convert('RGB')).astype('int16'))
            out.append(I)
        d = [int((abs(x - y).max(axis=2) > 24).sum()) for x, y in zip(*out)]; seen[h] = seen.get(h, 0) + 1
        print('%08X' % h, m, n, '耐久', w(a + 0x1C), d, flush=True)
