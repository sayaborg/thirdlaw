# 会話の窓の顔：取り出した絵（assets/original/sprites/faces）が、実機の画面にそのまま出るかを 1 px ずつ照らす（検証 509）。使い方：python3 facematch.py v|l 1 状態あたりの f [状態の名前に入る語]
import sys, glob, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from PIL import Image
g, N, word = sys.argv[1], int(sys.argv[2]), (sys.argv + [''] * 4)[3]
if g == 'v':
    from emu import Emu; e = Emu('v'); D = 'assets/original/romdata/states/'
else:
    from leynos_watch import emu, D; e = emu()
F = {os.path.basename(p)[:-4]: np.asarray(Image.open(p).convert('RGBA')).astype(int) for p in sorted(glob.glob('assets/original/sprites/faces/%s_*.png' % g))}
def find(scr, f):
    """顔の濃い点 1 つの色から候補を出し、全部の点を比べる。色の差は 8 まで（5 ビット・3 ビットの色の伸ばし方の差）"""
    ys, xs = np.nonzero(f[..., 3]); best = (0, 0, 0); H, W = f.shape[:2]; i = np.linspace(0, len(ys) - 1, 24).astype(int)
    sc = np.zeros((scr.shape[0] - H, scr.shape[1] - W), int)
    for k in i: sc += (np.abs(scr[ys[k]:ys[k] + sc.shape[0], xs[k]:xs[k] + sc.shape[1]] - f[ys[k], xs[k], :3]).max(2) <= 40)
    for y, x in zip(*np.nonzero(sc >= 20)):
        r = (np.abs(scr[y + ys, x + xs] - f[ys, xs, :3]).max(1) <= 40).mean(); best = max(best, (r, int(x), int(y)))
    return best
tot = {}
for p in sorted(glob.glob(D + '*.bin')):
    n = os.path.basename(p)[:-4]
    if word not in n: continue
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    got = {}
    for f in range(N):
        e.step(['RIGHT'] if f % 120 < 60 else [])
        if f % 45 == 44:
            s = np.asarray(e.em.get_screen()).astype(int)
            for k, a in F.items():
                r = find(s, a)
                if r[0] > .9 and (k not in got or r[0] > got[k][0]): got[k] = (round(r[0], 3), f, *r[1:])
    if got: print(n, got, flush=True)
    for k, v in got.items(): tot[k] = max(tot.get(k, (0,)), v)
print('合った顔', len(tot), '/', len(F), {k: v[0] for k, v in sorted(tot.items())}); print('出なかった顔', sorted(set(F) - set(tot)))
