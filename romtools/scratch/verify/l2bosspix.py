"""検証 578：レイノス2 のボス（画面にいる敵で耐久がいちばん大きい物）を倒し、処理の移り変わり・敵の数・爆発の数を出して、画面を /tmp/l2b_*.png に並べる（原作の絵なので外へ出さない）。
 python3 l2bosspix.py 状態 [待つ f] [倒す回数] [物の番号|-]"""
import sys, gzip, os, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from PIL import Image
st = sys.argv[1]; wait = int(sys.argv[2]) if len(sys.argv) > 2 else 200; K = int(sys.argv[3]) if len(sys.argv) > 3 else 1; no = sys.argv[4] if len(sys.argv) > 4 else '-'
F = [4, 14, 24, 36, 50, 64, 80, 100, 130, 160, 200, 240, 300, 360, 420, 500]
e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); S = lambda v: v - 65536 if v > 32767 else v
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
A = [0x06018824 + 120 * n for n in range(330)]; EMP = (0, 0x06034FB8)
p = '/home/claude/rom/saturn_save/%s.st' % st
e.load(open(p, 'rb').read()) if os.path.exists(p) else e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1)
C = [0]
def run(): C[0] += 1; W16(0x060189A8, 700); e.step(['A'] if os.environ.get('TALK') and C[0] % 40 < 3 else [])   # TALK=1：会話を A で送る
for f in range(wait): run()
P = lambda a: (S(e.peek16(a + 0x20)) / 16, S(e.peek16(a + 0x22)) / 16)
T = [n for n in range(81, 113) if L(A[n] + 4) not in EMP]; print(st, [(n, '%X' % L(A[n] + 4), e.peek16(A[n] + 0x1C), [round(q - 1024) for q in P(A[n])]) for n in T])
t = A[int(no)] if no != '-' else A[max(T, key=lambda n: (abs(P(A[n])[0] - 1024) < 300, S(e.peek16(A[n] + 0x1C))))]; print('倒す', A.index(t))
for k in range(K - 1): W16(t + 0x1C, 0); [run() for _ in range(150)]
W16(t + 0x1C, 0); old = L(t + 4); b0 = {a: L(a + 4) for a in A}; I = []; n = collections.Counter(); N = len(T)
for f in range(1, max(F) + 1):
    run(); h = {a: L(a + 4) for a in A}; q = sum(1 for i in range(81, 113) if h[A[i]] not in EMP)
    if h[t] != old: print('  f%d 本体 %X→%X' % (f, old, h[t])); old = h[t]
    if q != N: print('  f%d 敵の数 %d→%d' % (f, N, q)); N = q
    for i in range(113, 330):
        if h[A[i]] != b0[A[i]] and h[A[i]] not in EMP: n['%X' % h[A[i]]] += 1
    b0 = h
    if f % 40 == 0:
        if n: print('  f%d' % f, dict(n.most_common(6)))
        n.clear()
    if f in F: I.append(e.img().convert('RGB').copy())
c = Image.new('RGB', (1600, 2 * 142))
for i, m in enumerate(I): c.paste(m.resize((198, 140)), (i % 8 * 200, i // 8 * 142))
c.save('/tmp/l2b_%s.png' % st)
