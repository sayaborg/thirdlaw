"""検証 555：レイノス 1 面の基地の残り $807A を、操作の途中で −1 にして、文 $1E136 から失敗までを f で記録する（実）。146 章の lybase.py は、ST を付けない時に START を押して止めた（ポーズ）まま測っていた。
 python3 lybasefail.py [押すボタン（会話を送る）] [状態]"""
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
b = sys.argv[1] if len(sys.argv) > 1 else ''; st = sys.argv[2] if len(sys.argv) > 2 else 'st_stage1.bin'
e = emu(); e.load(open(D + st, 'rb').read()); e.run(30); e.data.memory.assign(0xFF0000 + 0x807A, '>i2', -1); q = None
L = lambda m, a: w16(m, a) << 16 | w16(m, a + 2)
for f in range(1500):
    e.step([b] if b and f % 30 < 3 else []); m = mem(e); v = ('係 %X' % L(m, 0x8000), '文 %X' % L(m, 0xDA22), '自機の耐久 %d' % m[0xB044], '自機の段 %04X' % w16(m, 0xB000), '残り %04X' % w16(m, 0x807A), '$809C %d' % w16(m, 0x809C))
    if v != q: print(f, *v); q = v
    if f in (200, 700, 1300): e.shot('/tmp/lybf_%s_%d.png' % (b or 'n', f))
