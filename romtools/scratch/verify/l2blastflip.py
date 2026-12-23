"""レイノス2：爆発の駒（色 $212x）が VDP1 で左右・上下に返されているか。l2blastspr.py と同じ撃ち方で、返しの向き flip（1 左右、2 上下）を爆発ごとに数える（試作 458）
  python3 -W ignore romtools/scratch/verify/l2blastflip.py [武器の番号=41] [状態] [枠] [処理…]"""
import sys, os, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
from leynos2_vdp1 import parse, cmds
e = W.e; a = sys.argv[1:]; k = int(a[0]) if a else 41; st = a[1] if len(a) > 1 else 'l2_run_m4_12000.st'; sl = int(a[2]) if len(a) > 2 else 1
W.load(st); e.run(2); W.setslot(sl, k); e.run(10); C = collections.Counter(); T = []
for f in range(500):
    e.step(['X' if sl == 1 else 'B'] if f % 60 < 2 else [])
    fl = [(c['src'], c['flip']) for c in cmds(parse(e.save())[0]) if c['colr'] >> 4 == 0x212 and 0x71000 <= c['src'] < 0x76000]
    for s, q in fl: C[q] += 1
    T.append(''.join(str(q) for s, q in fl))
print('返しごとの駒の数', dict(C)); print(T[40:160])
