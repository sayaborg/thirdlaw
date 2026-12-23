"""レイノス2：盾の耐久が 0 になった時に頼まれる効果音と、出る物（試作 458）。耐久を 12 に書きかえて撃たれるのを待つ。python3 -W ignore romtools/scratch/verify/l2shieldbreak.py"""
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W
e = W.e; P = lambda n: W.OT + 120 * n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
W.load('l2_run_m1_12000.st'); e.run(2); sh = P(19)
for f in range(12): e.step(['R'])
e.poke8(sh + 0x1C, 0); e.poke8(sh + 0x1D, 12); z = None; T = []; old = {}
for f in range(900):
    for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
    e.step(['R']); q = ['%02X' % e.peek16(0x06004DB4 + 4 * c) for c in range(8) if e.peek16(0x06004DB4 + 4 * c) != 0x28]; hp = e.peek16(sh + 0x1C)
    new = {n: '%08X' % u(P(n) + 48) for n in range(252) if u(P(n) + 4) == 0x060212A8}; T.append((f, hp, q, {n: v for n, v in new.items() if old.get(n) != v})); old = new
    if z is None and hp == 0: z = f
    if z is not None and f > z + 8: break
for t in T[-14:]: print(*t)
