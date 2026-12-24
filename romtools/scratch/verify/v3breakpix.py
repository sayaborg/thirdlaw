"""検証 573：壊せる区画を倒した時と倒さない時を並べて進め、画面の差の四角と点の数を f ごとに出す。写しは /tmp にだけ書く。
 python3 v3breakpix.py 状態 枠(16 進) [写す f …]"""
import sys, numpy as np; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
st, sl, F = sys.argv[1], int(sys.argv[2], 16), [int(v) for v in sys.argv[3:]]
def go(kill):
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.step([]); L = []
    if kill: e.data.memory.assign(0x7E0000 + sl + 10, '<u2', 0xFFFF)
    for f in range(90): e.step([]); L.append(np.array(e.em.get_screen()))
    return L
import gc
a = go(0); gc.collect(); b = go(1)
for f in range(90):
    d = (a[f] != b[f]).any(axis=2); y, x = np.nonzero(d)
    if f % 4 == 0: print(f, int(d.sum()), (x.min(), x.max(), y.min(), y.max()) if len(x) else '')
    if f in F: Image.fromarray(b[f]).save('/tmp/v3pix_%d.png' % f)
