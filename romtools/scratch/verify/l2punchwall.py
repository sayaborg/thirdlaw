"""検証 549：レイノス2 の PUNCH（番号 72）を壁の前で殴り、自機の横（1/16 px）の動きを、壁の無い所と並べる（実）。python3 l2punchwall.py 状態 [右へ歩く f] [先の向き LEFT|RIGHT]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; P = lambda n: W.OT + 120 * n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); X = lambda: u(0x06018960 + 0x9C)
s, n, d = sys.argv[1], int(sys.argv[2]), sys.argv[3]
W.load(s + '.st'); e.run(2); W.setslot(2, 72); e.poke8(W.SLOT + 128 + 8, 4); e.run(10); xs = []
for f in range(n): e.step([d]); xs.append(X())
e.run(40); a = X(); o = []; fist = []
for f in range(60):
    e.step(['B'] if 5 <= f < 7 else []); o.append((X() - a) / 16)
    q = [W.s16(e.peek16(P(k) + 32)) / 16 for k in range(33, 81) if u(P(k) + 4) == 0x06021AF0]
    if q: fist.append((f, q[0]))
print(s, d, n, '歩いた px', (xs[-1] - xs[0]) / 16 if xs else 0, '終わり 10 f に進んだ px', (xs[-1] - xs[-11]) / 16 if n > 10 else 0, '殴る間の自機の横', sorted(set(o)), '拳', fist[:1], fist[-1:], len(fist))
