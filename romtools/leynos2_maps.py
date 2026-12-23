"""レイノス2：任務ごとの地形の絵の全体を、実機の状態ファイルから描いて assets/original/bg/leynos2/map_m<N>.png に置く（原作の絵）。
  python3 romtools/leynos2_maps.py <状態ファイルの置き場>      （l2_run_m<N>_3000.st を使う。任務 6 は表 VIEWS。後ろに任務の番号を並べると、その任務だけ）
  python3 romtools/leynos2_maps.py <状態ファイルの置き場> --zones  （任務の途中で読みこむ区域の絵だけ。map_m<N>_z<k>.png、k は place_zones.json の区域の番号＋1。検証 75 章）
区域の読みこみ（任務 2 の c＝5、任務 5 の c＝7）は地図も入れかえるので、区域を読みこんだあとの状態から同じやり方で描く。任務 4 の区域は地形が同じなので描かない。"""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp2 import fullmap
Image.MAX_IMAGE_PIXELS = None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'bg', 'leynos2'); os.makedirs(out, exist_ok=True)
# 任務 → [絵のこの横 px から, 描く状態]。無ければ l2_run_m<N>_3000 だけ。任務 6 は途中で地形の絵の組（VRAM）が入れかわる：始めの艦・要塞・右の端の部屋（検証 409.3。実。〔訂正 試作 448〕前は 1 つの状態で全体を描き、艦が機械の部品の寄せ集めに見えた）
VIEWS = {6: [[0, 'l2_begin_m6'], [2048, 'l2_run_m6_3000'], [15360, 'l2_m6_lastroom']]}
ZONES = {2: ['l2_m2_base'], 5: ['l2_m5_s12']}   # 任務 → 区域ごとの、読みこんだあとの状態
if '--zones' in sys.argv:
    for m, sts in ZONES.items():
        for k, st in enumerate(sts):
            im = fullmap(open('%s/%s.st' % (sys.argv[1], st), 'rb').read(), 1, 0x38); fn = os.path.join(out, 'map_m%d_z%d.png' % (m, k + 1)); im.save(fn, optimize=True)
            a = im.getchannel('A'); print('任務', m, '区域', k + 1, im.size, '絵のある所 %.0f%%' % (100 * sum(a.histogram()[1:]) / (im.width * im.height)), os.path.getsize(fn) // 1024, 'KB')
    sys.exit()
for m in range(1, 8):
    if len(sys.argv) > 2 and str(m) not in sys.argv[2:]: continue
    im = None
    try:
        for x, st in VIEWS.get(m, [[0, 'l2_run_m%d_3000' % m]]):
            q = fullmap(open('%s/%s.st' % (sys.argv[1], st), 'rb').read(), 1, 0x38)
            if im is None: im = q
            else: im.paste(q.crop((x, 0, q.width, q.height)), (x, 0))
    except Exception as ex: print('任務', m, '描けない', repr(ex)[:120]); continue
    im.save(os.path.join(out, 'map_m%d.png' % m), optimize=True); a = im.getchannel('A'); print('任務', m, im.size, '絵のある所 %.0f%%' % (100 * sum(a.histogram()[1:]) / (im.width * im.height)), os.path.getsize(os.path.join(out, 'map_m%d.png' % m)) // 1024, 'KB')
