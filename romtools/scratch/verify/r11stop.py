"""検証 227：任務 1 の最後の敵 R11 本体（物体 108、段 ＋0）の止まる段 $060A4E7C（横を 1/16 ずつ 0 へ）と、そのあと絵の終わりを待つ段 $060A4ED0 の長さを数える（実）。
  python3 r11stop.py f数 状態（一時停止なら START で解く。自機の耐久は毎 f 戻す）"""
import sys, os, collections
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
b = OT + 120 * 108; ps = None; t = 0; out = collections.defaultdict(list); seq = []
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['LEFT'] if (f // 120) % 2 else ['RIGHT'])
    s = L(b)
    if s != ps:
        if ps in (0x060A4E7C, 0x060A4ED0): out['%08X' % ps].append((t, v0))
        t = 0; v0 = s16(e.peek16(b + 16)) / 16; seq.append('%04X' % (s & 0xFFFF))
    t += 1; ps = s
print('段の並び', ' '.join(seq[:40]))
for k, v in out.items(): print(k, len(v), '長さ（f, 入った時の横の速さ px/f）', v[:12])
