"""検証 586：レイノス2 任務 1 の R11 の部品と本体を、実機で 1 つずつ倒し（耐久を 0 に書く）、点・量・GL の動きを見る。 python3 l2r11kill.py [状態] [番地の頭,…]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from saturn_emu import Sat
st = sys.argv[1] if len(sys.argv) > 1 else 'l2_boss_m1_go'
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(4); T = 0x06018824
st3 = lambda: (e.peekL16(0x2FFC46), e.peekL8(0x2FFC01), e.peekL8(0x2FFC00)); h = lambda k: e.peek16(T + 120 * k + 4) << 16 | e.peek16(T + 120 * k + 6)
print('始め 点・量・GL', st3()); L = [(k, h(k), e.peek16(T + 120 * k + 0x1C)) for k in range(0, 130)]; print(' '.join('%d:%08X/%d' % q for q in L if q[1] and 0 < q[2] < 30000))
base = e.save()
for k, v, hp in [q for q in L if 107 < q[0] < 113]:
    if not v or not hp: continue
    e.load(base); a = st3(); p = T + 120 * k + 0x1C; e.poke8(p, 0); e.poke8(p + 1, 0); out = []
    for f in range(1, 40):
        e.run(1); b = st3()
        if b != a: out.append('f%d %s' % (f, b)); a = b
    print(k, '%08X' % v, 'もとの耐久', hp, '|', ' → '.join(out), flush=True)
