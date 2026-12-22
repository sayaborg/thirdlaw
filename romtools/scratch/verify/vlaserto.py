# ヴァルケン：LASER へ替えて、いつ光り始めるか（力 $005E が減り始める・線の 1 こま）。使い方：… 状態 前の武器 [hold]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
st, A = sys.argv[1], int(sys.argv[2]); H = len(sys.argv) > 3; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def P(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
def s(k): P(0x14D4, 200); e.step(k)
for i in range(5): P(0x66 + 2 * i, int(i in (A, 1)))
n = 0
while W(0x1974) != A and n < 400: s(['X'] if n % 25 == 0 else []); n += 1
P(0x5C + 2 * A, 40); P(0x5E, 40)
for _ in range(90): s([])
for f in range(12): s(['Y'] if H else [])
t = None; r = []; ob = {}
for f in range(120):
    s((['X'] if f < 2 else []) + (['Y'] if H or t is not None else []))
    if t is None and W(0x1974) == 1: t = f
    if t is not None: r.append((f - t, '%04X' % W(0x14CA + 0x2A - 0x2A + 0), W(0x5E), W(0x198E), W(0x1990)))
print(st, A, '→ 1', '押し続け' if H else '替わってから押す', '替わった f', t, '（替わってから f, 力, 込め, $1990）', [(q[0], q[2], q[3], q[4]) for q in r[:12]], '…', [(q[0], q[2]) for q in r[12:60:6]])
