# ヴァルケン：自機の動作ごとに、生まれた物を処理を選ばずに全部並べる（検証 556）。何も押さない時に生まれる物を引く。使い方：python3 vactborn.py 状態
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st = sys.argv[1]; b0 = open('assets/original/romdata/states/%s.bin' % st, 'rb').read()
A = {'何もしない': [], '歩く': [(5, 'RIGHT', 60)], '走る（A）': [(5, 'RIGHT', 60), (10, 'A', 50)], '走って止まる': [(5, 'RIGHT', 40), (10, 'A', 35)], '左へ走る': [(5, 'LEFT', 60), (10, 'A', 50)], '走って跳ぶ': [(5, 'RIGHT', 60), (8, 'A', 20), (30, 'B', 6)], '短く跳ぶ': [(5, 'B', 3)], '長く噴く': [(5, 'B', 60)], '盾': [(5, 'R', 40)], '持ちかえ': [(5, 'X', 3)], 'しゃがむ': [(5, 'DOWN', 40)], '撃たれる': 'hit', 'やられる': 'dead'}
def run(P, N=130):
    e.load(b0); old = None; O = collections.OrderedDict()
    for f in range(N):
        if P == 'dead' and f == 5: e.data.memory.assign(0x7E14D4, '<u2', 0)
        elif P == 'hit' and f == 5: e.data.memory.assign(0x7E14D8 - 0, '<u2', struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), 0x14D8)[0])
        elif P != 'dead': e.data.memory.assign(0x7E14D4, '<u2', 200)
        e.step([k for t, k, l in P if t <= f < t + l] if isinstance(P, list) else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        c = {s: (W(s), W(s + 2)) for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x17BC, 0x3A) if not 0x14CA <= s < 0x1504}
        if old is not None:
            for s in c:
                if c[s][0] and c[s][1] & 0x7F == 3 and not old[s][0]: O.setdefault('%04X' % c[s][0], []).append((f, S(s + 0x22) - S(0x14EC), S(s + 0x26) - S(0x14F0)))
        old = c
    return O
B = None
for n, P in A.items():
    if P == 'hit': continue
    O = run(P)
    if B is None: B = O; print(st, n, {k: len(v) for k, v in O.items()}); continue
    print(' ', n, {k: (len(v), v[:4]) for k, v in O.items() if k not in B or len(v) > len(B[k])}, flush=True)
