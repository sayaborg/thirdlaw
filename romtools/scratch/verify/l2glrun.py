# レイノス2 の実機：撃ちながら右へ進み、難しさ GL（$002FFC00）と倒した量（$002FFC01）の変わる f を並べる（検証 609 章）。使い方：python3 l2glrun.py 状態.st [f 数 3000]
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from saturn_emu import Sat
st = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1); f = T = 0; g = None; o = []; big = 0
P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1)
while f < N and T < 2 * N:
    T += 1; k = P(0x06018A58); tk = k >> 8 and k & 1; e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['B'] if f % 20 < 14 else []) + (['A'] if f % 90 < 20 else []))
    if tk: continue
    f += 1; q = (e.peekL8(0x002FFC00), e.peekL8(0x002FFC01)); big = max(big, q[1])
    if q != g: o.append('f%d GL%d 量%d' % (f, *q)); g = q
print(st, '自機の横', P(0x060189FC) * 4096 + P(0x060189FE) // 16, '｜', ' '.join(o)[:900])
