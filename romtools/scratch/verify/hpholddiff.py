# 3 作品：自機の耐久を毎 f どの値に保つかで、原作の動きが変わるかを見る（検証 416 章）。同じ状態・同じ操作で、値を変えて走らせ、主記憶の違いを数える
#  書くのは「前の f に減っていた時も、いなかった時も、毎 f 同じ値」。比べる相手は、その作品のふつうの満タン。耐久の欄と、計器の絵に使う欄だけが違うのが正常
# 使い方：python3 -W ignore romtools/scratch/verify/hpholddiff.py v|l|l2 f数 状態[,…] 満タン 値[,値…]
import sys, gzip, random; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
G, N, STS, BASE, VAL = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(','), int(sys.argv[4]), [int(q) for q in sys.argv[5].split(',')]
if G == 'v':
    from emu import Emu; e = Emu('v'); load = lambda s: e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read())
    hold = lambda v: e.data.memory.assign(0x7E14D4, '<u2', v); mem = lambda: np.frombuffer(bytes(e.ram()[0x7E0000])[:0x20000], np.uint8); K = [['RIGHT'], ['RIGHT', 'B'], ['Y'], ['LEFT'], ['Y', 'RIGHT'], []]; OBJ = (0x600, 0x1A00); HP = {0x14D4, 0x14D5}
elif G == 'l':
    from leynos_watch import emu, mem as M, D; e = emu(); load = lambda s: e.load(open(D + s + '.bin', 'rb').read())
    hold = lambda v: e.data.memory.assign(0xFFB044, '|u1', v); mem = lambda: np.array(M(e), np.uint8)[:0x10000]; K = [['RIGHT'], ['RIGHT', 'C'], ['B'], ['LEFT'], ['B', 'RIGHT'], []]; OBJ = (0xB000, 0xF000); HP = {0xB044}
else:
    from saturn_emu import Sat; e = Sat(); e.run(2); load = lambda s: e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % s).read())
    def hold(v): e.poke8(0x060189A8, v >> 8 & 255); e.poke8(0x060189A9, v & 255)
    mem = lambda: np.frombuffer(e.ram(), np.uint8).copy(); K = [['RIGHT'], ['RIGHT', 'A'], ['B'], ['LEFT'], ['B', 'RIGHT'], []]; OBJ = (0x100000 + 0x18824, 0x100000 + 0x18824 + 300 * 120); HP = set(range(0x1189A8, 0x1189AA))
def run(st, v):
    load(st); rnd = random.Random(7); k = []; out = []
    for f in range(N):
        if f % 25 == 0: k = rnd.choice(K)
        hold(v); e.step(k)
        if f % 10 == 9: out.append(mem())
    return out
for st in STS:
    A = run(st, BASE); same = run(st, BASE); print(st, '同じ値で 2 回：違う番地', max(int((a != b).sum()) for a, b in zip(A, same)))
    for v in VAL:
        B = run(st, v); first = {}; 
        for i, (a, b) in enumerate(zip(A, B)):
            for q in np.nonzero(a != b)[0]: first.setdefault(int(q), i * 10 + 9)
        for q in HP: first.pop(q, None)
        o = sorted((f, q) for q, f in first.items() if OBJ[0] <= q < OBJ[1]); r = sorted((f, q) for q, f in first.items() if not OBJ[0] <= q < OBJ[1])
        print('  ', st, '満タン', BASE, '→', v, '物の表の違い', len(o), 'いちばん早い', [(f, '%X' % q) for f, q in o[:5]], 'ほか', len(r), [(f, '%X' % q) for f, q in r[:6]], flush=True)
