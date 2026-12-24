# 3 作品の実機：止まった所から右を押したまま、EV f ごとに HO f だけ跳ぶボタンを押して進む。60 f ごとの進んだ px を並べる（検証 611 章）。使い方：python3 standhop.py v|l|l2 状態 [始めに右へ歩く f 0]
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st = sys.argv[1:3]; WK = int(sys.argv[3]) if len(sys.argv) > 3 else 0; R = 'assets/original/romdata/states/'
if g == 'l2':
    from saturn_emu import Sat; e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read(); J = 'A'
    P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); pos = lambda: ((P(0x060189FC) << 16 | P(0x060189FE)) / 16, P(0x06018A02) / 16); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
elif g == 'v':
    from emu import Emu; e = Emu('v'); B = open(R + st + '.bin', 'rb').read(); J = 'B'
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: r[a] | r[a + 1] << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    hold = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 100) for a in (0x14D4, 0x14FE)]
else:
    from emu import Emu; from leynos_watch import mem, w16, s32; e = Emu('l'); B = open(R + 'leynos/' + st + '.bin', 'rb').read(); J = 'B'
    def pos(): m = mem(e); return w16(m, 0xF096) + s32(m, 0xB03C), w16(m, 0xF098) + s32(m, 0xB038)
    hold = lambda: e.data.memory.assign(0xFFB044, '>u2', 0x0F00)
for name, EV, HO in (('歩く', 60, 0), ('60 f ごとに 4 f', 60, 4), ('60 f ごとに 20 f', 60, 20), ('押し続ける', 240, 239)):
    e.load(B); e.step([])
    for f in range(WK): hold(); e.step(['RIGHT'])
    for f in range(60): hold(); e.step([])
    a = pos(); T = []; ys = []
    for f in range(240):
        hold(); e.step(['RIGHT'] + ([J] if f % EV < HO else [])); ys.append(pos()[1])
        if f % 60 == 59: T.append(round(pos()[0] - a[0]))
    print(g, st, name, '始め', tuple(round(v) for v in a), '進み', T, '縦', round(min(ys)), round(max(ys)), flush=True)
