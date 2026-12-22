"""検証 346：滑る段の途中の近くの打撃（r10＋3＝2）は、自機が前で 80×24 px の中の時だけか（実）。
  python3 l2slidenear.py 状態 物体（0＝試合の 3 人目をさがす） 横の px…
  相手を自機から ±px に置いて向きを毎 f 決め、考える処理に滑る段の始め（任務 3：$060A22C8、任務 2 の R9：$060A6378）を 12 回書き、打撃へ入った回数を数える。"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def wl(a, v): w(a, v >> 16); w(a + 2, v & 65535)
D = 0x40B0 if '_m2' in sys.argv[1] else 0
e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
k = int(sys.argv[2]) or next(k for k in range(4, 120) if 0x060A1CA8 <= L(OT + 120 * k) < 0x060A2A00)
b = OT + 120 * k; B = e.save() if hasattr(e, 'save') else None
for px in map(int, sys.argv[3:]):
    for sd in (1, -1):
        for face in (0, 1):
            if B: e.load(B)
            n = [0, 0]; reach = 0
            for t in range(12):
                wl(b, 0x060A22C8 + D); e.poke8(b - 33, 0)
                for f in range(60):
                    w(0x060189A8, 700); w(b + 0x1C, 3000); e.poke8(b + 14, e.peek8(b + 14) & 254 | face); e.poke8(b + 10, 0)
                    w(b + 0x20, (1024 + sd * px) * 16); w(b + 0x22, L(OT + 360 + 0x20) & 65535); w(b + 18, 0)
                    was = e.peek8(b - 33); e.step([])
                    if e.peek8(b + 8) == 12 and L(b) == 0x060A2308 + D: reach += 1
                    m = e.peek8(b - 33)
                    if m == 2 and was != 2: n[1] += 1; break
                    if m == 1 and was != 1: n[0] += 1
            print(sys.argv[1], 'px', px, '相手は', '右' if sd > 0 else '左', '自機は', '前' if (face == 0) == (sd < 0) else '後ろ', '滑りの打撃', n[1], '/12 選ぶ段の打撃', n[0], 'こま 12 の f', reach, flush=True)
