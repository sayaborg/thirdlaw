"""検証 342：QZ の部品の砲の向き（物の ＋0x14＝r11＋12。1/1024 周、下が＋）の範囲と 1 f に回る量を実機で見る。芯を自機のまわりに 1 周させる。
 python3 l2qzlim.py [1 周の f] [半径 px]   表 $0603A2D0 の行（語 4・5＝下限・上限、語 0＝回る量）と並べる"""
import sys, math; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
F = int(sys.argv[1]) if len(sys.argv) > 1 else 1000; Rr = float(sys.argv[2]) if len(sys.argv) > 2 else 260
A = {n: [] for n in range(101, 113)}
for f in range(2 * F):
    t = 2 * math.pi * f / F * (1 if f < F else -1); w(0x060189A8, 700)
    for n in (99, 100): w(OT + 120 * n + 0x20, int((Rr * math.cos(t) + (46 if n == 100 else 0) + 1024) * 16)); w(OT + 120 * n + 0x22, int((Rr * math.sin(t) + 1024) * 16))
    e.step([])
    for n in A: A[n].append(s(e.peek16(OT + 120 * n + 0x14)))
for n, l in A.items():
    q = [s(e.peek16(0x0603A2D0 + 32 * (n - 96) + 2 * i)) for i in (0, 4, 5)]; l = l[150:]
    d = [min(abs(b - a), 1024 - abs(b - a)) for a, b in zip(l, l[1:])]
    print(n, '行', n - 96, '実 最小', min(l), '最大', max(l), '1 f の回り 最大', max(d), '｜表 範囲', q[1:], '回る量', q[0])
