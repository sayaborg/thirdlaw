# ヴァルケン：奥の面（BG2）の絵が画面に見えているか（色の近い点・そのうち暗くない点の数）と、状態の間で面の絵が同じかを見る（検証 410 章）
# 使い方：python3 -W ignore romtools/scratch/verify/vbg2seen.py 状態:進める f[,…]   始めの状態の絵と比べる
import sys; sys.path[:0] = ['romtools']
import numpy as np
import valken_far as F, emu
e = emu.Emu('v'); base = None
for one in sys.argv[1].split(','):
    st, n = one.split(':'); F.load(e, st); F.play(e, int(n), ['RIGHT']); r = F.ram(e); img, pic, sky, s, bs = F.seen(e, r); s = s[:224].astype(int); p = pic[..., :3].astype(int)
    near = (pic[..., 3] > 0) & (abs(p - s).max(2) < 25); near[:24] = False; lit = near & (s.max(2) > 48); base = img if base is None else base
    print(st, '場面', int(r[0x19D0]), '帯', bs, '画面で奥の面と合う点', int(near.sum()), 'うち暗くない点', int(lit.sum()), '面の絵が始めの状態と同じ割合 %.3f' % (img == base).all(2).mean())
