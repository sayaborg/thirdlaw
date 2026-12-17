"""検証 225：R14（試合 1 人目、段 $060A09F8 着地）の着地の長さを、絵の並び（r11＋32 ＝ 物体 ＋40 が $060A0D80 ふつう／$060A0DE4 重い）ごとに数える（実）。
  python3 r14land.py f数 状態…（一時停止なら START で解く。自機は 90 f ごとに左右へ歩かせ、耐久は毎 f 700 に戻す）"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
res = collections.defaultdict(list)
for st in sys.argv[2:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1)
    while e.peek16(0x06018A58) & 0x200:
        for _ in range(10): e.step(['START'])
        for _ in range(10): e.step([])
    t0 = {}; pv = {}
    for f in range(int(sys.argv[1])):
        e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
        e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
        for k in range(4, 113):
            b = OT + 120 * k; s = L(b)
            if (s & 0xFFFF) == 0x09F8 and (s >> 16) == 0x060A:
                if k not in t0: t0[k] = (f, L(b + 40), pv.get(k, 0))
            elif k in t0:
                f0, an, vy = t0.pop(k); res[(st, '%08X' % an)].append((f - f0, vy))
            pv[k] = s16(e.peek16(b + 18))
for key, v in sorted(res.items()):
    print(key, len(v), '長さ', collections.Counter(x for x, _ in v), '着く前の縦の速さ（1/16）', sorted(set(y for _, y in v))[:10])
