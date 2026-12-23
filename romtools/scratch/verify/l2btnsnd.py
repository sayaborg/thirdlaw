# レイノス2：ボタンを 1 つずつ押して、頼まれた効果音の番号と、呼んだ f・自機の印 r11+0（bit2 照準固定）を並べる（検証 519 章。見方は l2weaponsnd.py と同じ）
#  使い方：python3 -W ignore romtools/scratch/verify/l2btnsnd.py 状態…
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat, BTN
e = Sat(); e.run(2)
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def step(keys, f, F):
    for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)
    e.step(keys)
    for c in range(8):
        v = e.peek16(0x06004DB4 + 4 * c)
        if v != 0x28: F.append('%d:%02X' % (f, v & 0xFF))
SEQ = [('何も', [([], 90)])] + [(b, [([b], 4), ([], 40), ([b], 4), ([], 42)]) for b in BTN if b != 'START'] + [(b + ' 跳んで宙で押す', [([b], 10), ([], 14), ([b], 40), ([], 40)]) for b in ('B', 'A', 'Y')]
for st in sys.argv[1:]:
    B = gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()
    for n, S in SEQ:
        e.load(B); e.run(2); F = []; f = 0
        for k, c in S:
            for _ in range(c): step(k, f, F); f += 1
        print(st, n, F[:16], flush=True)
