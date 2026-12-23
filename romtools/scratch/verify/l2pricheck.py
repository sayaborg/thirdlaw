# レイノス2：手前に出る地形の型紙 map_m*_front.png（試作 449）を、ほかの状態の主記憶の地図・VRAM・SFCODE から作った手前の点と比べる（検証 415 章）。任務の途中で手前の色や絵の組が替わる所を探す
#  地図の横 512 px ごとに、同じ点の割合を出す。その状態の画面が見ている所は、自機の横 $060FB6xx でなく、地図の絵が今の VRAM と合う所（割合が高い所）で見る
# 使い方：python3 -W ignore romtools/scratch/verify/l2pricheck.py 任務:状態[,状態…] …
import sys, gzip; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np, os
from PIL import Image
from leynos2_vdp2 import regs
from l2frontmap import front
Image.MAX_IMAGE_PIXELS = None
rd = lambda st: next(gzip.open(p, 'rb').read() for p in ('assets/original/romdata/states/leynos2/%s%s.st.gz' % (d, st) for d in ('', 'rest_20261212/')) if os.path.exists(p))
for a in sys.argv[1:]:
    k, L = a.split(':'); fn = 'assets/original/bg/leynos2/map_m%s_front.png' % k   # 区域の型紙は 2_z1・5_z1
    if not os.path.exists(fn): print(k, '型紙なし'); M = None
    else: im = Image.open(fn); M = np.array(im.convert('RGBA'))[..., 3] > 0 if im.mode in ('RGBA', 'P', 'LA') else np.array(im.convert('L')) > 0
    for st in L.split(','):
        b = rd(st); code = int(regs(b)[0x26 // 2]) & 0xFF
        o = front(b, code); F = o == 2
        if M is None: print(st, 'SFCODE %02X' % code, '手前', int(F.sum())); continue
        h, w = min(F.shape[0], M.shape[0]), min(F.shape[1], M.shape[1]); same = F[:h, :w] == M[:h, :w]; any_ = F[:h, :w] | M[:h, :w]
        out = ['%d:%s' % (x, '%.2f' % ((same[:, x:x + 512] & any_[:, x:x + 512]).sum() / any_[:, x:x + 512].sum()) if any_[:, x:x + 512].any() else '-') for x in range(0, w, 512)]
        print(st, 'SFCODE %02X' % code, '地図', F.shape[::-1], '型紙', M.shape[::-1], '重なり', ' '.join(out), flush=True)
