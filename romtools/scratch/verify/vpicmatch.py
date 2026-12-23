# ヴァルケン：部品や表から組んだ 1 枚の絵を、実機の画面の中から探して画素で比べる（検証 409 章）
#  画面を何枚も撮り、絵を全部のずれで重ねて、合う点（3 色とも差 24 以内）の割合がいちばん高い所を出す。絵の半分以上が画面に入るずれだけを数える
# 使い方：python3 -W ignore romtools/scratch/verify/vpicmatch.py 絵（sprites/ の下。, で並べる） 状態[,状態…] フレーム数 [押すボタン（+ で並べる。無しは -）] [置き場（無しは -）] [f:番地=値,…（その f に 2 バイト書く。耐久を尽きさせる時）]
import sys, json, os; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
def fftconvolve(a, b):
    n = [a.shape[i] + b.shape[i] - 1 for i in (0, 1)]; return np.fft.irfft2(np.fft.rfft2(a, n) * np.fft.rfft2(b, n), n)
pics = sys.argv[1].split(','); N = int(sys.argv[3]); K = [k for k in (sys.argv[4] if len(sys.argv) > 4 else '').split('+') if k and k != '-']; OUT = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5] != '-' else None
WR = {int(q.split(':')[0]): [int(v, 16) for v in q.split(':')[1].split('=')] for q in (sys.argv[6].split(',') if len(sys.argv) > 6 else [])}
A = {p: np.array(Image.open('assets/original/sprites/%s.png' % p).convert('RGBA')).astype(np.float32) for p in pics}; top = {}
def score(a, s):   # 合う点の数を、色を 6 段に分けた面ごとの相互相関で数えて候補を出し、上の 8 つを画素で数え直す
    best = None; m = (a[..., 3] > 0).astype(np.float32); h, w = m.shape; H, W = s.shape[:2]
    inn = fftconvolve(np.ones((H, W), np.float32), m[::-1, ::-1]); sd = (fftconvolve((s ** 2).sum(2), m[::-1, ::-1]) - 2 * sum(fftconvolve(s[..., c], (a[..., c] * m)[::-1, ::-1]) for c in range(3)) + fftconvolve(np.ones((H, W), np.float32), ((a[..., :3] ** 2).sum(2) * m)[::-1, ::-1])) / np.maximum(inn, 1)
    sd[inn < min(0.5 * m.sum(), 12000)] = 1e9
    for i in np.argsort(sd, axis=None)[:8]:
        y, x = np.unravel_index(i, sd.shape); y -= h - 1; x -= w - 1; y0, x0, y1, x1 = max(0, y), max(0, x), min(H, y + h), min(W, x + w)
        q, t = a[y0 - y:y1 - y, x0 - x:x1 - x], s[y0:y1, x0:x1]; o = q[..., 3] > 0; g = float((np.abs(q[..., :3] - t).max(2) <= 24)[o].mean()); b = (round(g, 3), int(x), int(y), int(o.sum()))
        if best is None or b > best: best = b
    return best
e = Emu('v')
for st in sys.argv[2].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '|u1', 232)
        if f in WR: [e.data.memory.assign(0x7E0000 + WR[f][0] + i, '|u1', WR[f][1] >> 8 * i & 255) for i in (0, 1)]
        e.step(K if f % 40 < 30 else [])
        if f % 30: continue
        s = np.array(e.em.get_screen())[:224, :, :3].astype(np.float32)
        for p in pics:
            b = score(A[p], s)
            if b and (p not in top or b[0] > top[p][0][0]):
                top[p] = (b, st, f)
                if OUT: Image.fromarray(s.astype(np.uint8)).save('%s/%s.png' % (OUT, p.replace('/', '_')))
for p in pics: print(p, A[p].shape[:2], 'いちばん合う（割合, 画面の横, 縦, 点の数）・状態・f', top.get(p))
