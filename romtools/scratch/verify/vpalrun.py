# ヴァルケン：画面の色のうち、くり返し替わる物を画面そのものから拾う（検証 482 章。場面 10 の滝の拍子を、試作 526 と独立に確かめる）。使い方：python3 vpalrun.py 状態 [f の数]
# 自機も敵も動かない f だけを比べられるよう、何も押さずに進め、色の入れかわりだけで説明できる点（同じ 5 色の中で替わる点）の数と f を出す
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from collections import Counter
from emu import Emu
e = Emu('v'); st = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 40; e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); o = []
for f in range(n): e.data.memory.assign(0x7E0000 + 0x14D4, '<u2', 300); e.step([]); s = np.array(e.em.get_screen()).astype(int); o.append(s[:, :, 0] << 16 | s[:, :, 1] << 8 | s[:, :, 2])
o = np.array(o); per = [(p, int((o[p:] == o[:-p]).all(0).sum())) for p in (3, 6, 9, 12, 15)]; mv = (o[1:] != o[:-1]).any(0)
cyc = mv & (o[12:] == o[:-12]).all(0); ys, xs = np.where(cyc)
print(st, '動く点', int(mv.sum()), '12 f で元に戻る点', int(cyc.sum()), '範囲', (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())) if len(xs) else None)
if len(xs): print(' 替わる f', [f for f in range(1, n) if (o[f][cyc] != o[f - 1][cyc]).any()], '色の数', len(np.unique(o[:, cyc])))
