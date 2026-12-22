"""検証 345：「近い」の道具 $06032A74 は前にいる時だけか。試合の 3 人目（引数の状態と枠。任務 3 の 3 人目か任務 2 の R9）を自機から (±40, 0) px に置き、向きを毎 f 決めて、近くの打撃の絵（任務 3：$060A30AA・$060A3140、任務 2：$060A715A・$060A71F0）に入った回数を数える（実）。"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read(); O = 0x06018824 + 120 * int(sys.argv[2]); A = (0x060A715A, 0x060A71F0) if '_m2' in sys.argv[1] else (0x060A30AA, 0x060A3140); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
W = int(sys.argv[3]) if len(sys.argv) > 3 else 40
for sd in (1, -1):
    for face in (0, 1):
        e.load(B); e.run(1); n = [0, 0]; p = None; H = set()
        for f in range(900):
            w(0x060189A8, 700); w(O + 0x20, (1024 + sd * W) * 16); w(O + 0x1C, 3000); e.poke8(O + 0xE, (e.peek8(O + 0xE) & 254) | face); w(O + 0x22, 1024 * 16) if len(sys.argv) > 4 else None; e.step([])
            a = L(O + 0x28)
            if a != p:
                H.add('%X' % (a & 0xFFFFF))
                k = next((i for i in (0, 1) if A[i] <= a < A[i] + 0x90), None); k0 = next((i for i in (0, 1) if p and A[i] <= p < A[i] + 0x90), None)
                if k is not None and k != k0: n[k] += 1
            p = a
        ahead = (face == 0) == (sd < 0)
        print('相手は自機の', '右' if sd > 0 else '左', '向き', '左' if face else '右', '自機は', '前' if ahead else '後ろ', n, '縦', (e.peek16(O + 0x22) / 16 - 1024), len(H), sorted(H)[:12], flush=True)
