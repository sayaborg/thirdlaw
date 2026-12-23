# レイノス2：爆発 $06036938（処理 $06036F58）の絵を実機で見る。敵を 1 体倒し、爆発の物が生きている間、毎 f、その近くの VDP1 の駒（絵の番地・大きさ・色・物からのずれ）を出す
#  使い方：python3 -W ignore romtools/scratch/verify/l2boomspr.py [状態]
import sys, gzip; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
e = Sat(); e.run(2); D = 'assets/original/romdata/states/leynos2/'; st, SKIP = (sys.argv[1:] + ['l2_m4_r4b', ''][len(sys.argv) - 1:])[:2]
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
A = [0x06018824 + 120 * n for n in range(9, 300)]
e.load(gzip.open(D + st + '.st.gz').read()); e.run(70); hit = None
for f in range(300):
    W16(0x060189A8, 700); e.step([])
    if hit is None:
        for a in A[72:104]:
            h = L(a + 4); hp = e.peek16(a + 0x1C)
            if 0x060A0000 <= h < 0x060C0000 and 0 < hp < 0x4000 and '%08X' % h not in SKIP and L(a + 0x28) and e.peek16(a + 0x26) >= 0x2000: W16(a + 0x20, 0x4000 + 60 * 16); W16(a + 0x22, 0x4000 - 60 * 16); e.step([]); W16(a + 0x1C, 0); hit = f; print('倒した', '%08X' % h); break
        continue
    q = [a for a in A if L(a + 4) == 0x06036F58]
    if not q and f > hit + 3: print('消えた', f - hit); break
    if not q: continue
    a = q[0]; X, Y = e.peek16(a + 0x20) / 16, e.peek16(a + 0x22) / 16; v1, _, _ = parse(e.save())
    s = [('%X' % c['src'], c['w'], c['h'], '%X' % c['colr'], c['flip'], c['xy']) for c in cmds(v1) if 0x71000 <= c['src'] < 0x73700 and (c['colr'] >> 4) in (0x212, 0x211, 0x213)]
    print(f - hit, '物', len(q), (X, Y), '駒', len(s), [(c[0], '大きさ %d' % (c[5][1][0] - c[5][0][0]), '中心', (c[5][0][0] + c[5][1][0]) / 2, (c[5][0][1] + c[5][2][1]) / 2, '返し', c[4]) for c in s[:4]])
