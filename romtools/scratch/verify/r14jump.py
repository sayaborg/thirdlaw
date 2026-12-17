"""検証 226：R14（試合 1 人目）の跳ぶ段 $060A0930（こま 15 まで）・$060A0950（上がる）で、縦の位置と縦の速さが f ごとにどう変わるかを書く（実）。
  天井に当たる所を見るため、頭の点（−40 px）に地形がある f も書く。python3 r14jump.py f数 状態"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open(SAVE + sys.argv[2], 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b = OT + 120 * 112; n = 0; py = None
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    s = L(b) & 0xFFFF; y = s16(e.peek16(b + 0x22)) / 16
    if s in (0x08E4, 0x0930, 0x0950, 0x0A44, 0x0B40):
        print(f, '段 %04X' % s, 'こま', e.peek8(b + 8), '縦', y, '動き', None if py is None else y - py, '縦の速さ', s16(e.peek16(b + 18)) / 16)
        n += 1
    py = y
    if n > int(os.environ.get("MAXN", "160")): break
