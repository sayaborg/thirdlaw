# 3 作品：自機の耐久が減った f の前後 2 f（レイノスは 4 f）に頼まれた音の番号を数える（検証 401 章） 〔415 章〕目じるしを 0xFF から 0x28（優先のいちばん低い番号）に直した
#  使い方：python3 -W ignore romtools/scratch/verify/hurtsnd.py v|l|l2 f 数 状態 [状態 …]
import sys, collections, gzip; sys.path[:0] = ['romtools']
G, N = sys.argv[1], int(sys.argv[2])
if G == 'v':
    from emu import Emu
    e = Emu('v'); w = 0
    def load(s): global w; e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read()); w = bytes(e.ram()[0x7E0000])[0x100]
    def step(k):
        global w
        for i, x in ((0, 0), (1, 1)): e.data.memory.assign(0x7E0000 + 0x14D4 + i, '|u1', x)
        e.step(k); m = bytes(e.ram()[0x7E0000]); o = []
        while w != m[0x100]: w = 4 if w == 0x13 else w + 1; o.append(m[0x100 + w])
        return o, 256 - (m[0x14D4] | m[0x14D5] << 8)
elif G == 'l':
    from leynos_watch import emu, mem, w16, sb, D
    e = emu(); load = lambda s: e.load(open(D + s + '.bin', 'rb').read())
    def step(k):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.data.memory.assign(0xFF8088, '>i2', 0); e.step(k); m = mem(e); v = w16(m, 0x8088); return ([v - 1] if v else []), 16 - sb(m[0xB044])
else:
    from saturn_emu import Sat
    e = Sat(); e.run(2)
    def P(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
    def load(s): e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % s).read()); e.run(1); print(s, 'CD の曲', e.peek8(0x06003A2A), e.peek8(0x06003A22))
    def step(k):
        P(0x060189A8, 700); [P(0x06004DB4 + 4 * c, 0x28) for c in range(8)]; e.step(k); return [v for v in (e.peek16(0x06004DB4 + 4 * c) for c in range(8)) if v != 0x28], 700 - e.peek16(0x060189A8)
for s in sys.argv[3:]:
    load(s); L = [step(['RIGHT'] if f % 200 < 60 else []) for f in range(N)]; H = [f for f in range(1, N) if L[f][1] > 0]; r = 4 if G == 'l' else 2; near = set(g for f in H for g in range(f - 1, f + r) if 0 <= g < N)
    A = collections.Counter('%02X' % v for f in near for v in L[f][0]); B = collections.Counter('%02X' % v for f in range(N) if f not in near for v in L[f][0])
    print(s, '傷の回数', len(H), '傷の前後 %d f の音' % len(near), dict(A), 'ほかの %d f' % (N - len(near)), dict(B), flush=True)
