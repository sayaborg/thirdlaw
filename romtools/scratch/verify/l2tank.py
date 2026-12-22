# レイノス2：任務 1 の戦車 R5（$060A4238）の砲と向き（検証 374 章）。待つ段で砲が動くか、撃つ段の的のずれ ±40/1024、画面の中で振り向くか
# 使い方：python3 romtools/scratch/verify/l2tank.py 状態 f [右へ歩く f]
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 0; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); C = collections.Counter(); P = {}; tr = collections.defaultdict(list)
for f in range(F):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(['RIGHT'] if f < W else []); mx = s(e.peek16(0x060189AC))
    for n in range(81, 113):
        o = OT + 120 * n
        if L(o + 4) != 0x060A4238: P.pop(n, None); continue
        g = L(o + 80); k = {0x060A4420: '待つ', 0x060A4444: '撃つ'}.get(g, '%X' % g); arm = s(e.peek16(o + 22)); want = s(e.peek16(o - 14)); of = s(e.peek16(o - 10)); face = e.peek8(o + 14) & 1; x = s(e.peek16(o + 32)); side = int(mx < x); C[k] += 1; C['自機の側を向く' if face == side else '逆を向く'] += 1
        p = P.get(n)
        if p and p[0] == k: C[k + ' 砲が動いた f'] += arm != p[1]
        if p and p[2] != of: tr[n].append((f, '的', want, 'ずれ', of, '砲', arm, '差 px', (mx - x) / 16))
        P[n] = (k, arm, of)
print(st, dict(C)); [print('  物', n, v[:10]) for n, v in tr.items()]
