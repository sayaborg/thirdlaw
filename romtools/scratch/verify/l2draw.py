# レイノス2：任務の始めは武器を構えていない（$060FB7C0 ＝ FF）。撃つを押し続ける・離して押し直す時、いつ構えて、いつ 1 発目が出るか（検証 624 章）
#  使い方：python3 -W ignore romtools/scratch/verify/l2draw.py 状態のファイル…
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e
def run(st, seq):
    W.load(st); e.run(2); f = 0; u0 = e.peek16(0x060FB7C0); draw = shot = None; n0 = W.slot(2)[4]; z0 = None
    for k, n in seq:
        for _ in range(n):
            e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(k); f += 1
            if draw is None and e.peek16(0x060FB7C0) != u0: draw = f
            if shot is None and W.slot(2)[4] < n0: shot = f
    return '始め %04X 構えた f %s 1 発目の f %s' % (u0, draw, shot)
for st in sys.argv[1:]:
    print(st, 'B を 200 f 押し続ける', run(st, [([], 10), (['B'], 200)]), flush=True)
    for up in (12, 16, 20, 30, 45): print(st, 'B 押し始め 10 f 目・離す %d f 目・2 f あと B を押し続ける' % (up + 10), run(st, [([], 10), (['B'], up), ([], 2), (['B'], 100)]), flush=True)
    print(st, '連打（4 f 押す・4 f 離す）', run(st, [([], 10)] + [(['B'], 4), ([], 4)] * 16), flush=True)
