"""検証 568：物を自機の横（既定 70 px 右、40 px 上）へ毎 f 置いて、撃たれた数え（＋0C）に 9 を書いた時と書かない時の画面を引く。l2flashpix.py で画面の外だった物の確かめ。
 python3 l2flashat.py 状態:枠[:横,縦] …"""
import sys; sys.path[:0] = ['romtools']
import numpy as np
from saturn_emu import Sat
e = Sat(); e.run(2); OT = 0x06018824; w = e.peek16
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for q in sys.argv[1:]:
    st, n = q.split(':')[:2]; a = OT + 120 * int(n); b = OT + 360; out = []; X, Y = ([int(v) for v in q.split(':')[2].split(',')] if q.count(':') > 1 else (70, -40))
    for wr in (0, 1, 2):   # 2 は、遠くへ置いた時（見えているかの対照）
        e.load(open('/home/claude/rom/saturn_save/l2_%s.st' % st, 'rb').read()); e.run(4); I = []
        for f in range(24):
            W16(a + 0x20, w(b + 0x20) + (X if wr < 2 else X + 900) * 16 & 65535); W16(a + 0x22, w(b + 0x22) + Y * 16 & 65535); W16(0x060189A8, 700)
            if wr == 1 and f == 10: e.poke8(a + 0xC, 9)
            e.step([])
            if f >= 10: I.append(np.array(e.img().convert('RGB')).astype('int16'))
        out.append(I)
    D = lambda x, y: int((abs(x - y).max(axis=2) > 24).sum())
    print(st, n, '%04X%04X' % (w(a + 4), w(a + 6)), '見える点', D(out[0][5], out[2][5]), '光る', [D(x, y) for x, y in zip(out[0], out[1])], flush=True)
