# 自機の弾の枠（ヴァルケン 6 個 $112A〜、レイノス 10 個 $ACC0〜）が、どの武器・レベルで何個まで埋まるか。枠が全部埋まった f も数える（検証 427 章。366.2 の【未】の答え）
#  使い方：python3 romtools/scratch/verify/ownslotsall.py v|l 状態 [f の数]。撃つを押し続ける。向きは押さない・上の 2 通り
import sys, collections; sys.path.insert(0, 'romtools')
g, st = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 400
def show(name, C): print(g, st, name, '最大', max(C), '個。個数：f', sorted(C.items()), flush=True)
if g == 'v':
    from emu import Emu
    e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % st, 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
    def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
    for wp, nm in ((0, 'VULCAN'), (2, 'MISSILE'), (4, 'NAPALM')):   # LASER は弾の物を出さず、PUNCH は押すたびに 1 つ（検証 420.4）
        for L in (1, 2, 3):
            for d in ([], ['UP']):
                e.load(b); e.step([]); own = lambda: [poke(0x66 + 2 * i, L if i in (wp, 0) else 0) for i in range(5)]; own(); n = 0; C = collections.Counter()
                while W(0x1F0) != wp and n < 6: e.step(['X']); [e.step([]) for _ in range(40)]; n += 1
                own()
                for f in range(N):
                    if W(0x14D4) < 100: poke(0x14D4, 256)
                    e.step(d + ['Y']); C[sum(W(a) != 0 for a in range(0x112A, 0x1286, 0x3A))] += 1
                show('%s L%d %s 持てた %s' % (nm, L, d, W(0x1F0) == wp), C)
else:
    from leynos_watch import emu, mem, w16, D
    e = emu(); b = open(D + st + '.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v)
    for k in range(1, 15):
        for d in ([], ['UP']):
            e.load(b); put(0x8096, 0); put(0xD056, k); put(0xB746, 0); C = collections.Counter()
            for f in range(N):
                put(0xD09A, 0x99); e.data.memory.assign(0xFFB044, '|u1', 16); e.step(d + ['A']); m = mem(e); C[sum(w16(m, 0xACC0 + 0x2C * i) & 0xFFFF != 0 for i in range(10))] += 1
            show('武器 %d %s' % (k, d), C)
