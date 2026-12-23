# レイノス2：左下の小さい地図（レーダー）が何をどの割合で出すかを測る（検証 412 章）。画面の左下の窓の色の点を拾い、位置を表す点（水色＝自機、赤＝敵、黄）を、物の枠の位置と並べる
# 使い方：python3 romtools/scratch/verify/l2radar.py 状態[,…] [置き場]
import sys, gzip, collections; sys.path[:0] = ['romtools']
import numpy as np
from saturn_emu import Sat
e = Sat(); e.run(2)
for st in sys.argv[1].split(','):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read()); prev = None
    for f in range(0, 241, 60):
        a = np.array(e.img().convert('RGB')).astype(int); w = a[174:216, 8:72]; c = collections.Counter(map(tuple, (w.reshape(-1, 3) // 32 * 32).tolist())); r, g, b = w[..., 0], w[..., 1], w[..., 2]
        P = lambda m: [(int(x), int(y)) for y, x in zip(*np.nonzero(m))]; cy = P((g > 150) & (b > 150) & (r < 120)); rd = P((r > 200) & (g < 60) & (b < 60)); ye = P((r > 200) & (g > 180) & (b < 120)); mean = lambda q: tuple(round(float(v), 1) for v in np.mean(q, 0)) if q else None
        print(st, f, '水色', len(cy), mean(cy), '赤', len(rd), (min(rd), max(rd)) if rd else None, '黄', len(ye), mean(ye))
        for _ in range(60): e.step(['RIGHT'])
