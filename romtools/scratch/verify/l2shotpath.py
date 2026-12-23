# レイノス2：自機の弾の出る所と飛ぶ道（検証 495 章）。使い方：python3 l2shotpath.py 番号 [f 16]。撃った f から、新しく出た弾の物を、足もとからの横・上 px で 1 f ごとに出す
# 誘導弾（41 番など）は銃の枠で撃つと原作と違う所に出る。誘導弾は l2mslat.py か l2pmsl.py を使う
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as F
e = F.e; k = int(sys.argv[1]); N = int(sys.argv[2]) if len(sys.argv) > 2 else 16
F.load('l2_m1_play.st'); e.run(2); F.setslot(2, k); e.run(120); old = {n: q[0] for n, q in F.objs().items()}; at = None; a0 = F.slot(2)[4]; q = lambda a: ((e.peek16(a) - 0x4000) & 0xFFFF) / 16
s = lambda v: v - 4096 if v >= 2048 else v
print(k, F.N.get(str(k)), '自機の枠 0', s(q(F.OT + 0x20)), s(q(F.OT + 0x22)))
for f in range(60):
    e.step(['B'] if at is None and f > 6 else []); O = F.objs()
    if at is None and F.slot(2)[4] != a0: at = f
    if at is not None:
        P = ['%d:%X (%.0f,%.0f)' % (n, O[n][0] & 0xFFFFF, s(q(F.OT + 120 * n + 0x20)), -s(q(F.OT + 120 * n + 0x22))) for n in O if old.get(n) != O[n][0]]
        print('＋%d' % (f - at), len(P), P[:24])
        if f >= at + N: break
