"""レイノス2：任務ごとの地形の絵の全体を、実機の状態ファイルから描いて assets/original/bg/leynos2/map_m<N>.png に置く（原作の絵）。
  python3 romtools/leynos2_maps.py <状態ファイルの置き場>      （l2_run_m<N>_3000.st を使う。任務 6 は表 VIEWS。後ろに任務の番号を並べると、その任務だけ）
  python3 romtools/leynos2_maps.py <状態ファイルの置き場> --zones  （任務の途中で読みこむ区域の絵だけ。map_m<N>_z<k>.png、k は place_zones.json の区域の番号＋1。検証 75 章）
  python3 romtools/leynos2_maps.py <状態ファイルの置き場> --front  （物より手前に出る点の型紙だけ。map_m<N>[_z<k>]_front.png。検証 411.4。どの色が手前かは、絵を描いたのと同じ状態の SFCODE から読む。手前の点の無い任務は書かない）
区域の読みこみ（任務 2 の c＝5、任務 5 の c＝7）は地図も入れかえるので、区域を読みこんだあとの状態から同じやり方で描く。任務 4 の区域は地形が同じなので描かない。"""
import sys, os, gzip, glob
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp2 import fullmap
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
from pics import bits
Image.MAX_IMAGE_PIXELS = None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'bg', 'leynos2'); os.makedirs(out, exist_ok=True)
# 任務 → [絵のこの横 px から, 描く状態]。無ければ l2_run_m<N>_3000 だけ。任務 6 は途中で地形の絵の組（VRAM）が入れかわる：始めの艦・要塞・右の端の部屋（検証 409.3。実。〔訂正 試作 448〕前は 1 つの状態で全体を描き、艦が機械の部品の寄せ集めに見えた）
VIEWS = {6: [[0, 'l2_begin_m6'], [2048, 'l2_run_m6_3000'], [15360, 'l2_m6_lastroom']]}
ZONES = {2: ['l2_m2_base'], 5: ['l2_boss_m5_go']}   # 任務 → 区域ごとの、読みこんだあとの状態（任務 5 は前は l2_m5_s12。その状態ファイルはもう無いが、この状態から描いた絵は同じ。手前の色 SFCODE は任務 5 の途中で 18 → 1F に変わる）
args = [a for a in sys.argv[2:] if a.isdigit()]; opt = [a for a in sys.argv[2:] if not a.isdigit()]
def load(st):   # 状態：渡された置き場の .st、無ければリポジトリの .st.gz
    fn = '%s/%s.st' % (sys.argv[1], st); return open(fn, 'rb').read() if os.path.exists(fn) else gzip.open(glob.glob(os.path.join(out, '../../romdata/states/leynos2/**/%s.st.gz' % st), recursive=True)[0], 'rb').read()
def whole(views, front):   # 状態ごとの地図を、横の区切りで 1 枚に並べる
    im = None
    for x, st in views:
        q = fullmap(load(st), 1, 0x38, front); q = q if front else np.array(q)
        if im is None: im = q
        else: im[:, x:] = q[:, x:]
    return im
jobs = [('map_m%d' % m, VIEWS.get(m, [[0, 'l2_run_m%d_3000' % m]])) for m in range(1, 8)] if '--zones' not in opt else []
if opt: jobs += [('map_m%d_z%d' % (m, k + 1), [[0, st]]) for m, sts in ZONES.items() for k, st in enumerate(sts)]
for name, views in jobs:
    if args and name[5] not in args: continue
    try: im = whole(views, '--front' in opt)
    except Exception as ex: print(name, '描けない', repr(ex)[:120]); continue
    if '--front' in opt:
        fn = os.path.join(out, name + '_front.png'); print(name, im.shape[::-1], '手前の点 %.1f%%' % (100 * im.mean()))
        if im.any(): bits(im, fn)
    else: fn = os.path.join(out, name + '.png'); Image.fromarray(im).save(fn, optimize=True); print(name, im.shape[1::-1], '絵のある所 %.0f%%' % (100 * (im[..., 3] > 0).mean()))
    if os.path.exists(fn): print('  ', os.path.getsize(fn) // 1024, 'KB')
