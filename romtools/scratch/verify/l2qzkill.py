"""検証 586：レイノス2 任務 7 の QZ の砲・体を実機で 1 つずつ倒し（耐久を 0 に書く）、点 $002FFC46・倒した量 $002FFC01・段 GL $002FFC00 の動きを見る。
物の枠は $06018824 から 120 バイト（＋$1C 耐久。文書と同じ）。砲は処理 $060A1338、体は 100。耐久の持ち主は枠の外に別の写しがあるので、変わった f で確かめる。 python3 l2qzkill.py [状態]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from saturn_emu import Sat
st = sys.argv[1] if len(sys.argv) > 1 else 'l2_run_m7_4500'
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(4); T = 0x06018824
def st3(): return e.peekL16(0x2FFC46), e.peekL8(0x2FFC01), e.peekL8(0x2FFC00)
def h(k): return e.peek16(T + 120 * k + 4) << 16 | e.peek16(T + 120 * k + 6)
def keep(): 
    for a, v in ((0x060189A8, 90), (0x060189A9, 0)): e.poke8(a, v)
print('始め 点・量・GL', st3()); L = [(k, h(k)) for k in range(95, 116)]; print(' '.join('%d:%08X/%d' % (k, v, e.peek16(T + 120 * k + 0x1C)) for k, v in L))
for k in [k for k, v in L if v in (0x060A1338, 0x060A1396)] + [100]:
    a = st3(); p = T + 120 * k + 0x1C; e.poke8(p, 0); e.poke8(p + 1, 0); out = []
    for f in range(1, 76):
        e.run(1); b = st3()
        if b != a: out.append('f%d %s' % (f, b)); a = b
    print(k, '型', e.peek16(T + 120 * k + 8) & 255, '耐久', e.peek16(p), '|', ' → '.join(out), flush=True)
