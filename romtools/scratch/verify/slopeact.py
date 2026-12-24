# 3 作品の実機：坂を走る途中（地図の横が Q に着いた f）で操作を替えた時の進み（検証 644 章。試作は slopeact_proto.js）
#  使い方：python3 slopeact.py v|l|l2 状態 始めの横 right|left 替える横[,…]   始めの横まで行って（つかえたら跳ぶ）60 f 立ち、走る。
#  出す値：替えた時からの (前へ, 上へ) px を 15・30・60・120 f で。前＝走っていた向き。D は走るまま、離す・逆・ダッシュ（向きも押したまま。レイノスには無い）
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st, X, d, Q = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].upper(), [int(q) for q in sys.argv[5].split(',')]
if g == 'l2':
    from saturn_emu import Sat; e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read(); J, K = 'A', 'R2'
    P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); pos = lambda: ((P(0x060189FC) << 16 | P(0x060189FE)) / 16, P(0x06018A02) / 16); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
elif g == 'v':
    from emu import Emu; e = Emu('v'); B = open('assets/original/romdata/states/' + st + '.bin', 'rb').read(); J, K = 'B', 'A'
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: int(r[a]) | int(r[a + 1]) << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    hold = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 256) for a in (0x14D4, 0x14FE)]
else:
    from emu import Emu; from leynos_watch import mem, w16, s32; e = Emu('l'); B = open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read(); J, K = 'B', None
    def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
    hold = lambda: e.data.memory.assign(0xFFB044, '>u2', 0x0F00)
def step(k): hold(); e.step(k)
e.load(B); e.step([]); n = stuck = 0; last = None; w = 1 if pos()[0] < X else -1
while (X - pos()[0]) * w > 0 and n < 6000:
    p = pos()[0]; stuck = stuck + 1 if last is not None and abs(p - last) < 0.2 else 0; last = p; step(['RIGHT' if w > 0 else 'LEFT'] + ([J] if stuck > 6 and n % 60 < 40 else [])); n += 1
for f in range(60): step([])
print('着いた', '%.0f %.0f' % pos(), n, 'f', flush=True); S = e.save(); s = 1 if d == 'RIGHT' else -1; o = 'LEFT' if s > 0 else 'RIGHT'
for q in Q:
    for nm, k in [('走る', [d]), ('離す', []), ('逆', [o])] + ([('ダッシュ', [d, K])] if K else []):
        e.load(S); step([]); n = 0
        while (pos()[0] - q) * s < 0 and n < 400: step([d]); n += 1
        a = pos(); T = []
        for f in range(1, 121):
            step(k); p = pos()
            if f in (15, 30, 60, 120): T.append('(%.0f, %.0f)' % ((p[0] - a[0]) * s, a[1] - p[1]))
        print(g, st, d, '横 %.0f 縦 %.0f' % a, nm, ' '.join(T), flush=True)
