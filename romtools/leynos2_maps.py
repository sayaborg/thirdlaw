"""レイノス2：任務ごとの地形の絵の全体を、実機の状態ファイルから描いて assets/original/bg/leynos2/map_m<N>.png に置く（原作の絵）。
  python3 romtools/leynos2_maps.py <状態ファイルの置き場>      （l2_run_m<N>_3000.st を使う）
  python3 romtools/leynos2_maps.py <状態ファイルの置き場> --zones  （任務の途中で読みこむ区域の絵だけ。map_m<N>_z<k>.png、k は place_zones.json の区域の番号＋1。検証 75 章）
区域の読みこみ（任務 2 の c＝5、任務 5 の c＝7）は地図も入れかえるので、区域を読みこんだあとの状態から同じやり方で描く。任務 4 の区域は地形が同じなので描かない。"""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp2 import fullmap
Image.MAX_IMAGE_PIXELS = None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'bg', 'leynos2'); os.makedirs(out, exist_ok=True)
ZONES = {2: ['l2_m2_base'], 5: ['l2_m5_s12']}   # 任務 → 区域ごとの、読みこんだあとの状態
if '--zones' in sys.argv:
    for m, sts in ZONES.items():
        for k, st in enumerate(sts):
            im = fullmap(open('%s/%s.st' % (sys.argv[1], st), 'rb').read(), 1, 0x38); fn = os.path.join(out, 'map_m%d_z%d.png' % (m, k + 1)); im.save(fn, optimize=True)
            a = im.getchannel('A'); print('任務', m, '区域', k + 1, im.size, '絵のある所 %.0f%%' % (100 * sum(a.histogram()[1:]) / (im.width * im.height)), os.path.getsize(fn) // 1024, 'KB')
    sys.exit()
for m in range(1, 8):
    fn = '%s/l2_run_m%d_3000.st' % (sys.argv[1], m)
    try: im = fullmap(open(fn, 'rb').read(), 1, 0x38)
    except Exception as ex: print('任務', m, '描けない', repr(ex)[:120]); continue
    im.save(os.path.join(out, 'map_m%d.png' % m), optimize=True); a = im.getchannel('A'); print('任務', m, im.size, '絵のある所 %.0f%%' % (100 * sum(a.histogram()[1:]) / (im.width * im.height)), os.path.getsize(os.path.join(out, 'map_m%d.png' % m)) // 1024, 'KB')
