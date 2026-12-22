# レイノス2：艇 R3・R4 が出た所と目標の高さ（検証 374 章）。出た f から、縦の位置と目標 r10＋16 を世界の高さで追う
# 使い方：python3 romtools/scratch/verify/l2boatborn.py 状態 f 考える処理の番地… [-k キー]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); K = [sys.argv[sys.argv.index('-k') + 1]] if '-k' in sys.argv else []; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s32 = lambda v: v - (1 << 32) if v >> 31 else v
old = {n: L(OT + 120 * n + 4) for n in range(81, 113)}; T = {}
for f in range(F):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(K); base = s32(L(0x06018A00))
    for n in range(81, 113):
        o = OT + 120 * n; k = L(o + 4)
        if k != old[n] and k and old[n] in (0, 0x060A05D4, 0x060A05D0, 0x06034FB8) : T[n] = [f, '%X' % k, []]
        old[n] = k
        if n in T and len(T[n][2]) < 700: T[n][2].append((round((s(e.peek16(o + 0x22)) + base) / 16, 1), round(s32(L(o - 36 + 16)) / 16, 1), '%X' % k))
for n, (f, k, v) in T.items(): print(st, '物', n, 'f', f, k, v[:4], '…', [q[:2] for q in v[10::40]])
