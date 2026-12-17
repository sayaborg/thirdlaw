"""検証 230：試合 2 人目（物体 112、毎 f の処理 $060A4628）の段の並びを書き、撃つ段 $060A4C48 の始まりの間（組の間）を数える（実）。
  python3 l2duel2seq.py f数 [状態]（一時停止を START で解く。自機は 90 f ごとに左右へ）"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
e.load(open(SAVE + (sys.argv[2] if len(sys.argv) > 2 else 'l2_duel_m3_r2.st'), 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b = OT + 120 * 112; ps = None; t0 = 0; seq = []; shots = []
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    s = L(b) & 0xFFFF
    if s != ps:
        if ps is not None: seq.append('%04X:%d' % (ps, f - t0))
        if s == 0x4C48: shots.append(f)
        t0 = f; ps = s
print(' '.join(seq[:120]))
print('撃つ段の始まり', shots[:30]); print('間', [b - a for a, b in zip(shots, shots[1:])])
