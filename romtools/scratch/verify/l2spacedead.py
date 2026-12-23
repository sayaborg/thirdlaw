"""検証 502：レイノス2 の宇宙の任務（5・7）で、敵の耐久を 0 にしたあと、その枠が何 f 残り、どう動くか（自機からの px）。種類（処理の番地）ごとに 1 回。使い方：python3 l2spacedead.py 状態 [状態 …]"""
import sys, gzip, glob; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
e = Sat(); e.run(2); D = {q.split('/')[-1][:-6]: q for q in glob.glob('assets/original/romdata/states/**/*.st.gz', recursive=True)}; P16 = lambda a: e.peek16(a); S = lambda v: v - 65536 if v > 32767 else v
L = lambda a: P16(a) << 16 | P16(a + 2); W = lambda a, v: (e.poke8(a, v >> 8), e.poke8(a + 1, v & 255)); at = lambda a: (P16(a + 0x20) / 16 - 1024, P16(a + 0x22) / 16 - 1024)
A = [0x06018824 + 120 * n for n in range(9, 300)]; done = set()
for st in sys.argv[1:]:
    raw = gzip.open(D[st]).read(); e.load(raw); e.run(1); G = {}
    def step(): W(0x060189A8, 700); e.step([])
    for f in range(3): step()
    for a in A[60:]:
        h, hp = L(a + 4), P16(a + 0x1C)
        if 0x060A0000 <= h < 0x060C0000 and 0 < hp < 0x4000 and L(a + 0x28) and h not in done: done.add(h); G[a] = [h, hp, [at(a)], []]
    for f in range(10):
        step(); [G[a][2].append(at(a)) for a in G]
    for a in G: W(a + 0x1C, 0)
    for f in range(120):
        step()
        for a, g in G.items():
            if len(g[3]) == f and L(a + 4): g[3].append((L(a + 4), *at(a)))
    for a, (h, hp, b, d) in G.items():
        v0 = [(b[-1][i] - b[0][i]) / (len(b) - 1) for i in (0, 1)]; seq = []
        for q in d:
            if not seq or seq[-1][0] != q[0]: seq.append([q[0], 0, q[1:], q[1:]])
            seq[-1][1] += 1; seq[-1][3] = q[1:]
        print(st, '%08X' % h, '耐久', hp, '前の速さ (%.2f, %.2f)' % tuple(v0), '→', ' / '.join('%08X %d f (%.2f, %.2f)px/f' % (q[0], q[1], (q[3][0] - q[2][0]) / max(1, q[1] - 1), (q[3][1] - q[2][1]) / max(1, q[1] - 1)) for q in seq[:4]) or '次の f に消えた')
