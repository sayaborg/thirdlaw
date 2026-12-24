# 実機：しゃがむと、歩く・跳ぶ・ダッシュを重ねた時の動き（検証 621 章。combo.py の組を差しかえた物）。使い方：python3 crouchmix.py v|l|l2 状態 [助走の f]
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st = sys.argv[1:3]; WK = int(sys.argv[3]) if len(sys.argv) > 3 else 60; R = 'assets/original/romdata/states/'
COMBO = [['下を押したまま前', None, lambda f: 'EF'], ['前へ歩きながら下', '', lambda f: 'EF'], ['歩いて下だけ', '', lambda f: 'E'], ['下を押したまま跳ぶ', None, lambda f: 'E' + 'J' * (f < 6)], ['下と前で跳ぶ', None, lambda f: 'EF' + 'J' * (f < 6)], ['ダッシュ中に下', 'D', lambda f: 'EFD'], ['上と前', None, lambda f: 'UF'], ['前だけ', None, lambda f: 'F']]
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
K.update(F='RIGHT', B='LEFT', E='DOWN', U='UP')
for name, ex, fn in COMBO:
    e.load(B); e.step([])
    for f in range(WK if ex is not None else 0): hold(); e.step([K['F']] + [K[c] for c in ex or '' if c in K])
    if ex is None:
        for f in range(60): hold(); e.step(['DOWN'] if fn(9).startswith('E') else [])
    a = pos(); T = []; Y = []
    for f in range(120):
        hold(); e.step([K[c] for c in dict.fromkeys(fn(f)) if c in K]); p = pos(); Y.append(a[1] - p[1])
        if f % 15 == 14: T.append(round(p[0] - a[0]))
    print(g, name, '始め', round(a[0]), '横', *T, '上がり', round(max(Y)), flush=True)
