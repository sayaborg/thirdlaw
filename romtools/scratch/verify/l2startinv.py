# レイノス2：任務の始めの f から自機が傷を受けるか。護衛の状態に居る敵の誘導弾（処理 $06036528。共通のプログラム）の枠を丸ごと写し、自機の撃たれる箱の中心へ置く（検証 427 章。414.4 の【未】の答え）
#  使い方：python3 romtools/scratch/verify/l2startinv.py
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from saturn_emu import Sat
e = Sat(); e.run(2); O = 0x06018824; B = lambda n: O + 120 * n; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s = lambda v: v - 65536 if v > 32767 else v
load = lambda st: (e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()), e.run(1))
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
load('l2_m4_escort'); src = next(n for n in range(81, 200) if L(B(n) + 4) == 0x06036528); ROW = [e.peek8(B(src) - 44 + i) for i in range(120)]
for m in range(1, 8):
    out = []
    for t in (0, 5, 30, 90):
        load('l2_begin_m%d' % m)
        for f in range(t): e.step([])
        n = next(n for n in range(113, 128) if L(B(n) + 4) == 0); hp = e.peek16(B(3) + 0x1C); got = None
        for i, v in enumerate(ROW): e.poke8(B(n) - 44 + i, v)
        for f in range(20):
            p = L(B(3) + 76)
            if p and L(B(n) + 4) == 0x06036528: w(B(n) + 0x20, e.peek16(B(3) + 0x20) + s(e.peek16(p)) & 65535); w(B(n) + 0x22, e.peek16(B(3) + 0x22) + s(e.peek16(p + 4)) & 65535)
            e.step([]); v = e.peek16(B(3) + 0x1C)
            if v != hp: got = (t + f, hp, v); break
        out.append(('置いた f %d' % t, '減った（f, 前, 後）' if got else '減らない', got, '弾 %08X' % L(B(n) + 4)))
    print('任務', m, out, flush=True)
