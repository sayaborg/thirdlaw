"""検証 587：レイノス2 任務 3 の試合の相手を実機で倒し（耐久 ＋$1C を 0 に書く）、点 $002FFC46・量 $002FFC01・GL $002FFC00 が動くかを見る。 python3 l2duelpts.py 状態"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(4); T = 0x06018824
st3 = lambda: (e.peekL16(0x2FFC46), e.peekL8(0x2FFC01), e.peekL8(0x2FFC00)); h = lambda k: e.peek16(T + 120 * k + 4) << 16 | e.peek16(T + 120 * k + 6); hp = lambda k: e.peek16(T + 120 * k + 0x1C)
b0 = e.save(); print(sys.argv[1], '始め 点・量・GL', st3())
for k in [k for k in range(81, 113) if h(k) >> 16 == 0x060A or h(k) >> 16 == 0x060B]:
    if not 100 < hp(k) < 30000: continue
    e.load(b0); a = st3(); v, q = h(k), hp(k); p = T + 120 * k + 0x1C; e.poke8(p, 0); e.poke8(p + 1, 0); out = []
    for f in range(1, 150):
        e.run(1); b = st3()
        if b != a: out.append('f%d %s' % (f, b)); a = b
        if len(out) > 2: break
    print('  物', k, '%08X' % v, 'もとの耐久', q, '|', ' → '.join(out), flush=True)
