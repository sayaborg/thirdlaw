# 実機 3 作品：何も押さずに真上へ跳び、押す長さごとに高さと横のずれ（px）を見る（検証 618 章）。使い方：python3 jumpdrift.py v|l|l2
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g = sys.argv[1]; R = 'assets/original/romdata/states/'
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; J = 'A'; s = W.s16; load = lambda: W.load('l2_m1_play.st'); step = lambda k: e.run(1, k); pos = lambda: (((e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)) / 16, s(e.peek16(0x06018A02)) / 16)
else:
    from emu import Emu
    e = Emu(g); J = 'B'; P = R + ('leynos/st_stage2_play.bin' if g == 'l' else 'st_sc10_mid.bin'); load = lambda: e.load(open(P, 'rb').read())
    if g == 'l':
        from leynos_watch import mem, w16, s32
        pos = lambda: (w16(mem(e), 0xF096) + s32(mem(e), 0xB03C), w16(mem(e), 0xF098) + s32(mem(e), 0xB038)); hp = lambda: e.data.memory.assign(0xFFB044, '>u2', 0xF00)
    else:
        def pos(): r = e.ram()[0x7E0000]; w = lambda a: int(r[a]) | int(r[a + 1]) << 8; q = lambda v: v - 65536 if v > 32767 else v; return w(0x19CC) + q(w(0x14EC)), w(0x19CE) + q(w(0x14F0))
        hp = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 100) for a in (0x14D4, 0x14FE)]
    def step(k): hp(); e.step(k)
for H in (10, 44, 90):
    load(); [step([]) for _ in range(90)]; a = pos(); T = []
    for f in range(260): step([J] if f < H else []); T.append(pos())
    print(g, '押す', H, '高さ', round(a[1] - min(t[1] for t in T), 1), '横のずれ', round(T[-1][0] - a[0], 1), flush=True)
