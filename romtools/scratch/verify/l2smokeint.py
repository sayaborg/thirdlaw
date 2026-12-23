# レイノス2：自機の誘導弾の煙の出る間と寿命を、VDP1 の命令の表（絵 $73700＋128×コマ、色 $2190）と弾の物の数え（枠の ＋9 残りの命・＋15 数え）で測る（検証 391 章）。使い方：python3 … 武器の番号 …（行の番号は leynos2_weapon_fire の R）
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
from leynos2_vdp1 import parse, cmds
e = W.e
def u32(p): return e.peek16(p) << 16 | e.peek16(p + 2)
for k in map(int, sys.argv[1:]):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(1, k); e.run(10); R = []
    for f in range(70):
        e.step(['X'] if f < 2 else [])
        q = [((t['src'] - 0x73700) // 128, tuple(t['xy'][0])) for t in cmds(parse(e.save())[0]) if t['colr'] == 0x2190 and 0x73700 <= t['src'] < 0x73A80 and t['xy']]
        o = [(n, e.peek8(W.OT + 120 * n + 9), e.peek8(W.OT + 120 * n + 15), e.peek8(W.OT + 120 * n + 11)) for n in range(19, 81) if u32(W.OT + 120 * n + 4) == 0x06021AF0]
        R.append((f, sorted(i for i, _ in q), o[:3]))
    print('武器', k); [print('  ', *r) for r in R[:34]]
    print('   画面の煙の数', [len(r[1]) for r in R])
