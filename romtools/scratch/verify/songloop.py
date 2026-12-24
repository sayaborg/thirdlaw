"""検証 586：曲のファイル（作品_song番号）の中身と、くり返しの切れ目を確かめる。 1) ヴァルケン・レイノスの曲を見本（vsongseg.py・lybgmseg.py の状態）と比べる代わりに、曲どうしが別の曲かと、始まりの無音の長さを見る。 2) 切れ目：終わりの直前 1.5 秒と始めの直前 1.5 秒、終わりのあと 1.5 秒と始めのあと 1.5 秒の波形の相関。 python3 songloop.py"""
import sys, json, glob, os; sys.path[:0] = ['romtools/scratch/verify']
import numpy as np
import seref as R
L = json.load(open('assets/original/sound/loops.json')); HZ = R.HZ
def cc(a, b):   # ±20 ms ずらした一番高い相関
    n = len(a); m = 0; k = HZ // 50; A = a[k:n - k]; A = A - A.mean()
    F = np.correlate(b - b.mean(), A, 'valid'); return float(F.max() / (np.linalg.norm(A) * np.linalg.norm(b[:len(A)]) + 1e-9)), (int(F.argmax()) - k) * 1000 / HZ
for p in sorted(glob.glob('assets/original/sound/*/*song*.mp3')):
    n = os.path.basename(p)[:-4]; x = R.mp3(p); on = np.flatnonzero(np.abs(x) > 60); q = L.get(n); s = '%-10s 長さ %.1f 秒 始まりの無音 %.2f 大きさ %d' % (n, len(x) / HZ, on[0] / HZ, np.sqrt((x ** 2).mean()))
    if q:
        a, b = [int(v * HZ) for v in q[:2]]; w = int(1.5 * HZ); s += ' 切れ目 %.2f〜%.2f' % (q[0], q[1])
        if a >= w: s += ' 直前 %.2f（ずれ %.1f ms）' % cc(x[b - w:b], x[a - w:a])
        if b + w <= len(x): s += ' 直後 %.2f（ずれ %.1f ms）' % cc(x[b:b + w], x[a:a + w])
        q30 = [int(np.sqrt((x[i:i + HZ // 10] ** 2).mean())) for i in range(a, b - HZ // 10, HZ // 10)]; s += ' 切れ目の間の無音 %.1f 秒' % (sum(v < 40 for v in q30) / 10)
    else: s += ' 切れ目なし'
    print(s, flush=True)
