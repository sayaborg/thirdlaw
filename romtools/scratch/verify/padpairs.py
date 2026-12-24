# 3 作品の自機：全部のボタンの 1 つずつと 2 つの組を、自機の状態ごとに押し、自機と武器の変数のどこが変わるかを並べる（検証 624 章）
#  使い方：python3 romtools/scratch/verify/padpairs.py v|l|l2 状態のファイル 立|歩|宙|落 [f]
#  1 つずつ：何も足さない時と違った番地。組：2 つのどちらだけでも変わらなかったのに、組で変わった番地（＝組だけの働き）
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g, st, mode = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 36
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; B = ['B', 'A', 'Y', 'X', 'L', 'R', 'L2', 'R2']; J = 'A'; RG = [(0x06018970, 0x06018A60), (0x060FB600, 0x060FB7E0)]
    def load(): W.load(st); e.run(10)
    def snap(): return {a: e.peek16(a) for lo, hi in RG for a in range(lo, hi, 2)}
    def keep(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), st), 'rb').read()
    def load(): e.load(raw); [e.step([]) for _ in range(10)]
    if g == 'v':
        B = ['Y', 'B', 'A', 'X', 'L', 'R']; J = 'B'; RG = [(0x14CA, 0x1520), (0x1920, 0x1B00)]
        def snap(): r = e.ram()[0x7E0000]; return {a: struct.unpack_from('<H', r, a)[0] for lo, hi in RG for a in range(lo, hi, 2)}
        def keep(): [e.data.memory.assign(0x7E0000 + a, '<u2', 100) for a in (0x14D4, 0x14FE)]
    else:
        B = ['A', 'B', 'C']; J = 'B'; RG = [(0xB030, 0xB0A0), (0xB700, 0xB760), (0xD080, 0xD0C0)]
        def snap(): b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return {a: struct.unpack_from('>H', b, a)[0] for lo, hi in RG for a in range(lo, hi, 2)}
        def keep(): e.data.memory.assign(0xFFB044, '>u2', 0xF00)
K = B + ['UP', 'DOWN', 'LEFT', 'RIGHT']
PRE = {'立': ([], 0, [], 0, []), '歩': (['RIGHT'], 24, [], 0, ['RIGHT']), '宙': ([J], 12, [], 4, []), '落': ([J], 45, [], 14, [])}[mode]
def run(k):
    load()
    for h, n in ((PRE[0], PRE[1]), (PRE[2], PRE[3])):
        for _ in range(n): keep(); e.step(h)
    o = []
    for f in range(N):
        keep(); e.step(list(dict.fromkeys(PRE[4] + k)))
        if f in (1, 5, 11, 19, 27, N - 1): o.append(snap())
    return o
base = run([]); one = {}
def diff(o): return {a for p, q in zip(o, base) for a in p if p[a] != q[a]}
h = lambda s: ' '.join('%X' % (a & 0xFFFF) for a in sorted(s)[:14]) + (' …' if len(s) > 14 else '')
print('#', *sys.argv[1:])
for k in K:
    if k in PRE[4]: one[k] = set(); continue
    one[k] = diff(run([k])); print(mode, k, len(one[k]), h(one[k]), flush=True)
for i, a in enumerate(K):
    for b in K[i + 1:]:
        if {a, b} in ({'UP', 'DOWN'}, {'LEFT', 'RIGHT'}) or a in PRE[4] or b in PRE[4]: continue
        x = diff(run([a, b])) - one[a] - one[b]
        if x: print(mode, a + '＋' + b, len(x), h(x), flush=True)
