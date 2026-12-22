"""検証 343：試合の相手などの砲が 1 f に回る量と範囲を実機で見る。60 f ごとに相手を自機の上 180 px／下 180 px へ置きかえて砲を振らせる。
 python3 l2duelturn.py 状態 [f]"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); F = int(sys.argv[2]) if len(sys.argv) > 2 else 500
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
e.step(['START']); e.step(['START']) if e.peek16(0x06018A58) & 0x200 else None
c = [n for n in range(81, 113) if 0x060A0000 <= L(OT + 120 * n + 4) < 0x060B0000]; A = {n: [] for n in c}; hal = 0
for f in range(F):
    t = e.peek16(0x06018A58); hal += t & 1 and t >> 8 > 0
    for n in c: w(OT + 120 * n + 0x20, (1024 + 160) * 16); w(OT + 120 * n + 0x22, (1024 + (180 if f // 60 & 1 else -180)) * 16)
    w(0x060189A8, 700); e.step((['START'] if t & 0x200 and f % 8 < 3 else []) + (['A'] if t & 1 and f % 16 < 8 else []))
    for n in c: A[n].append((s(e.peek16(OT + 120 * n + 0x14)), '%X' % L(OT + 120 * n + 4)))
import collections
for n in c:
    l = [a for a, _ in A[n]]; d = collections.Counter(min(abs(b - a), 1024 - abs(b - a)) for a, b in zip(l, l[1:])); print(sys.argv[1], n, A[n][0][1], '砲', min(l), '〜', max(l), '回り', d.most_common(5), '止まった f', hal)
