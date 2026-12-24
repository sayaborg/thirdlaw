"""検証 587：レイノス2 任務 4 の艇（灰 R3 と緑 R4。同じ処理 $060A0708）の装甲 ＋$1E と、倒した時の点・量を実機で見る。 python3 l2r4kill.py 状態"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); T = 0x06018824
st3 = lambda: (e.peekL16(0x2FFC46), e.peekL8(0x2FFC01), e.peekL8(0x2FFC00)); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); done = set()
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 700):
    e.run(1, ('RIGHT',) if f % 200 < 120 else ())
    for k in range(81, 113):
        p = T + 120 * k
        if k not in done and L(p + 4) == 0x060A0708 and 0 < e.peek16(p + 0x1C) < 30000:
            done.add(k); a = st3(); q = (e.peek16(p + 0x1C), e.peek16(p + 0x1E), '%04X' % e.peek16(p + 8), '%04X' % e.peek16(p + 10), '%04X' % e.peek16(p + 0x18)); e.poke8(p + 0x1C, 0); e.poke8(p + 0x1D, 0); e.run(2); print(sys.argv[1], f, '物', k, '耐久・装甲・＋8・＋A・＋18', q, a, '→', st3(), flush=True)
