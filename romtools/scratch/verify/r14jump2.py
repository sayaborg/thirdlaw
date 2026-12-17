"""検証 226：R14（試合 1 人目）の跳ぶ構え $060A0930 の長さ、上がる $060A0950 で縦の速さどおり動かない f（天井で押し戻された見込み）、
  浮く $060A0B40 の終わりの数え r10＋16（0 より大きければ天井で終わった）を数える（実）。python3 r14jump2.py f数 状態"""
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
b = OT + 120 * 112; ps = None; py = pvy = None; run = 0
crouch = collections.Counter(); odd = []; hov = []; rise = collections.Counter(); jumps = 0
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    s = L(b) & 0xFFFF; y = s16(e.peek16(b + 0x22)); vy = s16(e.peek16(b + 18)); c = s16(e.peek16(b - 36 + 16))
    if s == 0x0930: run += 1
    elif ps == 0x0930: crouch[run] += 1; run = 0
    if ps == 0x0950 and s == 0x0950:
        rise['1 f'] += 1
        if y - py != pvy: odd.append((f, y - py, pvy))
    if ps == 0x0950 and s == 0x0998: jumps += 1
    if ps == 0x0B40 and s != 0x0B40: hov.append((f, pc, pvy, '%04X' % s))
    ps, py, pvy, pc = s, y, vy, c
print('構え 0930 の長さ', sorted(crouch.items()), '上がる段から落ちる段へ', jumps, '上がる f', rise)
print('上がる段で縦の速さどおりでない f（f, 動き, 前の縦の速さ。1/16）', odd[:20], len(odd))
print('浮くの終わり（f, 数え, 縦の速さ, 次の段）', hov[:20])
