# 自機の姿勢（立つ・歩く・走る・下）ごとに、撃った弾が最初に見えた所を床の面から測る（検証 444 章）。使い方：python3 posemuzzle.py v|l|l2
#  床の面は自機の点から、v 21 px・l 16 px・l2 0 px 下（検証 324.3）。値は（前 px, 床から上 px）と回数
import collections, os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]; S = os.path.join(ROOT, 'assets/original/romdata/states')
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; FIRE, DASH = 'B', 'R2'
    def load(): W.load('l2_m1_play.st'); e.run(30)
    def keep(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
    def shots(): return {k: (v[0], v[2] - W.s16(e.peek16(0x060189AC)) / 16, W.s16(e.peek16(0x060189AE)) / 16 - v[3]) for k, v in W.objs().items()}
    face = lambda: 1
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(S, 'st_after11b.bin' if g == 'v' else 'leynos/st_boot_22.bin'), 'rb').read()
    FIRE, DASH = ('Y', 'A') if g == 'v' else ('A', 'C'); E = '<' if g == 'v' else '>'
    X, Y, P, FL = (0x22, 0x26, 0x14CA, 21) if g == 'v' else (0xC, 8, 0xB030, 16)
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    def load(): e.load(raw); [e.step([]) for _ in range(20)]
    def keep(): pass
    def shots():
        m = mem(); u = lambda a, t='h': struct.unpack_from(E + t, m, a)[0]; R = range(0x112A, 0x1286, 0x3A) if g == 'v' else range(0xA000, 0xC000, 2)
        return {s: (u(s, 'H'), u(s + X) - u(P + X), u(P + Y) + FL - u(s + Y)) for s in R if s != P and u(s, 'H')}
for n, hold, wait in (('立つ', [], 0), ('歩く', ['RIGHT'], 30), ('走る', ['RIGHT', DASH], 30), ('下', ['DOWN'], 40)):
    C = collections.Counter()
    for t in range(12):   # 撃つ f を 5 f ずつずらして、足の運びの違う所を拾う
        load(); [(keep(), e.step(hold)) for _ in range(wait + 5 * t)]; a = shots()
        for f in range(8):
            keep(); e.step(hold + [FIRE]); b = shots(); d = [v for k, v in b.items() if (k not in a or a[k][0] != v[0]) and 4 < abs(v[1]) < 70 and -10 < v[2] < 70]
            if d: C.update((round(v[1]), round(v[2])) for v in d); break
            a = b
    print(g, n, sorted(C.items(), key=lambda q: -q[1])[:10])
