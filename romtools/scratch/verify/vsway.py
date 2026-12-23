"""検証 540：ヴァルケンの敵と、立っている自機の横の差（実）。python3 vsway.py 状態 f数  （1 度 64 px 以内へ来たあと、処理の番地ごと）"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); G = collections.defaultdict(list); B = collections.Counter(); st = {}
S = lambda v: v - 65536 if v > 32767 else v
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step(['Y'] if f % 40 < 2 and f < 900 else []); R = e.ram()[0x7e0000]; W = lambda a: int(R[a]) | int(R[a + 1]) << 8
    px = S(W(0x14EC))
    for a in range(0x1578, 0x17BD, 0x3A):
        h = W(a); hp = W(a + 0xA)
        if not h or not hp or hp > 0x7FFF: st.pop(a, None); continue
        x = S(W(a + 0x22)); d = x - px; q = st.setdefault(a, [0]); q[0] |= abs(d) < 64
        if q[0]: k = '%02X:%04X 組 %04X' % (R[a + 2], h, W(a + 0x20)); G[k].append(d); B[k] += x < 0 or x >= 256
for k, L in sorted(G.items(), key=lambda t: -len(t[1])):
    if len(L) < 200: continue
    L.sort(); q = lambda p: L[min(len(L) - 1, int(p * len(L)))]; print(sys.argv[1], k, 'のべ', len(L), 'f 横の差 5%%  %d 50%% %d 95%% %d 端 %d %d 画面の外 %d%%' % (q(.05), q(.5), q(.95), L[0], L[-1], 100 * B[k] / len(L)))
