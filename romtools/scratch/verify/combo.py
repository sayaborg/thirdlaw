# 3 作品の実機：走ってからの操作の組み合わせで、横と縦の動きを 15 f ごとに並べる（検証 612 章。試作は combo_proto.js）。使い方：python3 combo.py v|l|l2 状態 [助走の f 60]
#  組は COMBO の表：[名前, 走っている間の余分のボタン, f 番目に押すボタンを返す式]。F 前、B 後ろ、J 跳ぶ、D ダッシュ、S 撃つ
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st = sys.argv[1:3]; WK = int(sys.argv[3]) if len(sys.argv) > 3 else 60; R = 'assets/original/romdata/states/'
COMBO = [['歩く→逆', '', lambda f: 'B'], ['歩く→撃ちながら逆', '', lambda f: 'BS'], ['歩く→跳ぶ', '', lambda f: 'F' + 'J' * (f < 4)], ['歩く→跳んで宙で逆', '', lambda f: 'J' * (f < 4) + ('F' if f < 4 else 'B')], ['歩く→跳んで離す', '', lambda f: 'J' * (f < 4)], ['歩く→噴射して逆', '', lambda f: 'J' + ('F' if f < 4 else 'B')], ['止まる→後ろへ跳ぶ', None, lambda f: 'B' + 'J' * (f < 4)], ['止まる→後ろへ噴射', None, lambda f: 'BJ']]
if g != 'l': COMBO += [['ダッシュ→逆', 'D', lambda f: 'B'], ['ダッシュ→跳ぶ', 'D', lambda f: 'F' + 'J' * (f < 4)], ['ダッシュ→離す', 'D', lambda f: ''], ['止まる→後ろへダッシュ', None, lambda f: 'BD']]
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
K.update(F='RIGHT', B='LEFT')
for name, ex, fn in COMBO:
    e.load(B); e.step([])
    for f in range(WK): hold(); e.step([K['F']] + [K[c] for c in ex or ''])
    if ex is None:
        for f in range(60): hold(); e.step([])
    a = pos(); T = []; Y = []
    for f in range(120):
        hold(); e.step([K[c] for c in dict.fromkeys(fn(f)) if c in K]); p = pos(); Y.append(a[1] - p[1])
        if f % 15 == 14: T.append(round(p[0] - a[0]))
    print(g, name, '始め', round(a[0]), '横', *T, '上がり', round(max(Y)), flush=True)
