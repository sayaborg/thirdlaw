"""検証 539：ヴァルケン場面 6 の一騎打ちの敵の、画面の横の範囲（実）。python3 v6range.py 押す向き(NONE|LEFT|RIGHT) f数"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s6_late.bin', 'rb').read()); d = sys.argv[1]; X = []; P = []; H = set()
W = lambda a: int(R[a]) | int(R[a + 1]) << 8
S = lambda v: v - 65536 if v > 32767 else v
for f in range(int(sys.argv[2])):
    e.step([d] if d != 'NONE' else []); e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); R = e.ram()[0x7e0000]
    for s in range(0x1578, 0x17BD, 0x3A):
        if W(s) in (0xD3B9, 0xD3C1, 0xD381): X.append((S(W(s + 0x22)), f)); H.add(W(s)); P.append(S(W(0x14EC))); break
print(d, 'f', len(X), '横', min(X), max(X), '自機', min(P), max(P), '端の外に居た f', sum(x < 0 or x >= 256 for x, _ in X), [hex(h) for h in H], '場面', hex(W(0x19D0)))
print([x for x, _ in X[::150]])
