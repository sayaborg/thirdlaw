# 3 作品の実機：立った所から、ボタン 1 つだけ（と、撃つを足した組）を 240 f 押し続け、体が動くかを見る（検証 620 章。試作は onehold_proto.js）。使い方：python3 onehold.py v|l|l2 状態
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st = sys.argv[1:3]; R = 'assets/original/romdata/states/'
if g == 'l2':
    from saturn_emu import Sat; e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read(); K = dict(J='A', D='R2', S='B')
    P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); pos = lambda: ((P(0x060189FC) << 16 | P(0x060189FE)) / 16, P(0x06018A02) / 16); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
elif g == 'v':
    from emu import Emu; e = Emu('v'); B = open(R + st + '.bin', 'rb').read(); K = dict(J='B', D='A', S='Y')
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: r[a] | r[a + 1] << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    hold = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 100) for a in (0x14D4, 0x14FE)]
else:
    from emu import Emu; from leynos_watch import mem, w16, s32; e = Emu('l'); B = open(R + 'leynos/' + st + '.bin', 'rb').read(); K = dict(J='B', S='A')
    def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
    hold = lambda: e.data.memory.assign(0xFFB044, '>u2', 0x0F00)
N = dict(v=['', 'DOWN', 'UP', 'A', 'X', 'L', 'R', 'Y'], l=['', 'DOWN', 'UP', 'A', 'C'], l2=['', 'DOWN', 'UP', 'L1', 'R1', 'L2', 'R2', 'Y', 'X', 'C', 'B'])[g]; S = K['S']
for ks in [[k] if k else [] for k in N] + [[k, S] for k in N if k and k != S]:
    e.load(B); e.step([])
    for f in range(90): hold(); e.step([])
    a = pos(); T = []
    try:
        for f in range(240): hold(); e.step(ks); p = pos(); T.append((round(p[0] - a[0], 1), round(p[1] - a[1], 1)))
        for f in range(60): hold(); e.step([])
        p = pos()
    except Exception as x: print(g, ks, '押せない', repr(x)[:60]); continue
    print(g, '+'.join(ks) or '何も押さない', '（f:横, 縦）', ' '.join('%d:%g,%g' % (f + 1, *T[f]) for f in (9, 29, 59, 119, 239)), '離して 60 f', (round(p[0] - a[0], 1), round(p[1] - a[1], 1)), flush=True)
