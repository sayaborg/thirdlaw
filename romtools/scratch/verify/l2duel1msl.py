"""検証 202：試合 1 人目（$060A013C、l2_duel_m3_r1 では物 112）が誘導弾（動き $06036528）を出すかを見る（実）。
  枠 0〜299（物体の表 $06018824、120 B）で ＋0 か ＋4 が $06036528 の枠が新しく現れた f を数え、そのときの相手の動き ＋0 を出す。
  python3 l2duel1msl.py f数 [歩く向き]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
st = open('/home/claude/rom/saturn_save/l2_duel_m3_r1.st', 'rb').read()
OT = 0x06018824; foe = OT + 120 * 112
e = Sat(); e.run(2); e.load(st); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
key = sys.argv[2] if len(sys.argv) > 2 else 'none'
prev = set(); n = 0
for f in range(int(sys.argv[1])):
    e.step([key] if key != 'none' and f >= 150 else [])
    cur = {k for k in range(300) if 0x06036528 in (L(OT + 120 * k), L(OT + 120 * k + 4))}
    new = cur - prev
    if new: n += len(new); print('f', f, '新しい誘導弾の枠', sorted(new), '相手の動き %08X' % L(foe))
    prev = cur
print('誘導弾', n)
