"""検証 356：レイノス2 の試合の相手（物 112）が跳ぶ時の始めの速さと、上がった高さを実機で数える。 python3 l2d2jump.py 状態 f"""
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2])
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000
for _ in range(20):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
o = OT + 112 * 120; J = []; pv = 0; y = top = None; hp0 = s16(o + 0x1C)
print(st, '処理 %X' % (e.peek16(o + 4) << 16 | e.peek16(o + 6)), '型', e.peek8(o - 34), '耐久', hp0)
P = OT + 360
for f in range(F):
    e.poke8(P + 0x1C, 2); e.poke8(P + 0x1D, 188); e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    v = s16(o + 0x12)
    if v <= -16 and pv >= 0: J.append([f, v / 16, s16(o + 0x10) / 16, '%X' % (e.peek16(o) << 16 | e.peek16(o + 2)), 0.0, s16(o + 0x22) / 16])
    if J and v < 0: J[-1][4] = max(J[-1][4], round(J[-1][5] - s16(o + 0x22) / 16, 1))
    pv = v
print('跳んだ回', len(J), '[f, 始めの縦 px/f（負が上）, 横, 段, 上がった高さ px（自機からの縦の差の変わり）, 出た時の縦の差]'); [print('  ', j) for j in J[:26]]
