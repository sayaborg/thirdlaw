"""検証 552：レイノス2 の状態ごとに、武器の枠・選んでいる枠・倍率・装備の欄（$060FB7E0〜+31、枠の頭 16 バイトずつ）を並べ、装備の無い状態を分ける（実）。"""
import sys, glob, os; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; r = {}
for p in sorted(glob.glob('/home/claude/rom/saturn_save/l2_*.st')):
    n = os.path.basename(p); W.load(n)
    if e.peek16(0x06018A14) not in (128, 144, 160, 176, 192, 208, 256, 320, 384): continue
    k = tuple(e.peek16(W.SLOT + 64 * i) >> 8 for i in range(8))
    r.setdefault((k, e.peek8(0x060FB7E7), e.peek16(0x06018A14), e.peek16(0x060202F8), e.peek16(0x06018824 + 0x1C)), []).append(n[3:-3])
for k, v in sorted(r.items(), key=lambda q: -len(q[1])): print(k, len(v), ' '.join(v)[:900])
