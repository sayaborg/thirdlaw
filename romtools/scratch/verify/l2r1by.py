"""検証 372：歩く機体の別種（動き $060A2C74）の、考える処理（段）ごとの r11＋14（絵の縦のずれ。誘導弾は ＋14 − 7 px から出る）を毎 f 集める（実）。81 章の表に無い段（減速 $060A30BC・止まりぎわ $060A3174・構え・着地）を埋める
  python3 l2r1by.py l2_boss_m1_go.st 3000"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s16 = lambda v: v - 65536 if v >= 32768 else v; R = collections.defaultdict(collections.Counter)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for m in range(9, 120):
        if L(OT + 120 * m + 4) == 0x060A2C74: R['%08X' % L(OT + 120 * m)][round(s16(e.peek16(OT + 120 * m + 22)) / 16, 1)] += 1
for k in sorted(R): print(k, '計', sum(R[k].values()), 'f', dict(R[k].most_common(8)))
