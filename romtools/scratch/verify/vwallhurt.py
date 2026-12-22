"""検証 346：隔壁（処理 $82:BF52）と伸びる柱（$82:FA01）の絵が、耐久の少ない時に変わるか（実）。
  python3 vwallhurt.py 状態 [押すキー]   物が出るまで進め、耐久を高い値と低い値にして 2 f 後の画面を比べる。"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
from PIL import Image
e = Emu('v'); R = lambda: e.ram()[0x7E0000]; W = lambda a: (lambda m: int(m[a]) | int(m[a + 1]) << 8)(R())
def put(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0001 + a, '|u1', v >> 8)
e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); keys = sys.argv[2:]
for f in range(2400):
    put(0x14D4, 500); e.step(keys)
    s = next((s for s in range(0x600, 0x1B00, 2) if W(s) in (0xBF52, 0xFA01) and W(s + 2) in (0x8283, 0x8382) and 20 < W(s + 0x22) < 236 and W(s + 0x11 + 1) & 255 > 24), None)
    if s is None: continue
    h = W(s); own = W(s + 0xA); b = e.em.get_state(); r = []
    for hp in ((110, 36, 35, 5) if h == 0xBF52 else (600, 512, 511, 1)):
        e.load(b); put(s + 0xA, hp); e.step([]); put(s + 0xA, hp); e.step([]); r.append(np.array(e.em.get_screen()).copy())
    print(sys.argv[1], f, '%04X' % h, '元の耐久', own, 'x', W(s + 0x22), '1 つ目との違い px', [int((x != r[0]).any(2).sum()) for x in r]); Image.fromarray(np.hstack(r)).save('/tmp/%s.png' % sys.argv[1]); break
else: print(sys.argv[1], '出ない')
