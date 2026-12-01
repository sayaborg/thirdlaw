"""レイノス2：任務ごとの地形の絵の全体を、実機の状態ファイルから描いて assets/original/bg/leynos2/map_m<N>.png に置く（原作の絵）。
  python3 romtools/leynos2_maps.py <状態ファイルの置き場>      （l2_run_m<N>_3000.st を使う）"""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp2 import fullmap
Image.MAX_IMAGE_PIXELS = None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'bg', 'leynos2'); os.makedirs(out, exist_ok=True)
for m in range(1, 8):
    fn = '%s/l2_run_m%d_3000.st' % (sys.argv[1], m)
    try: im = fullmap(open(fn, 'rb').read(), 1, 0x38)
    except Exception as ex: print('任務', m, '描けない', repr(ex)[:120]); continue
    im.save(os.path.join(out, 'map_m%d.png' % m), optimize=True); a = im.getchannel('A'); print('任務', m, im.size, '絵のある所 %.0f%%' % (100 * sum(a.histogram()[1:]) / (im.width * im.height)), os.path.getsize(os.path.join(out, 'map_m%d.png' % m)) // 1024, 'KB')
