"""検証 229：飛ぶ艇（毎 f の処理 $060A0708）の横の速さ（物体 ＋10）の最大を、次の枠の ＋04 の処理ごとに数える（実）。
  21 章：次の枠の処理が $06034FB8 なら横の上限が半分（4 px/f）。216 章：3 つに 1 つの艇だけ次の枠が下げられた機体 $060A1EB0 になる。python3 l2boatcap.py 状態 f数"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
mx = collections.defaultdict(lambda: collections.defaultdict(float))
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step(['RIGHT'] if (f // 200) % 2 else ['LEFT'])
    for k in range(4, 299):
        if L(OT + 120 * k + 4) == 0x060A0708:
            nx = '%08X' % L(OT + 120 * (k + 1) + 4); v = abs(s16(e.peek16(OT + 120 * k + 16))) / 16
            mx[k][nx] = max(mx[k][nx], v)
for k, d in sorted(mx.items()): print('物', k, {a: b for a, b in d.items()})
