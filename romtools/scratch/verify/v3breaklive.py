"""検証 573：実機で、ステージ3 の外の壊せる区画を 1 つ倒し（耐久に負）、地図の区画の番号（$7F:2B92〜）が替わったますと、生まれた物（処理の番地と画面の位置）を f ごとに出す。
 python3 v3breaklive.py 状態 枠(16 進)"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
st, sl = sys.argv[1], int(sys.argv[2], 16); e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); A = e.data.memory
def M(): r = e.ram(); a = bytes(r[0x7E0000]); return a if len(a) > 0x10000 else a + bytes(r[0x7F0000])
e.step([]); m0 = M(); W = lambda m, a: m[a] | m[a + 1] << 8; S = lambda v: v - 65536 if v > 32767 else v
print('物 %04X 副の箱 %04X 位置' % (W(m0, sl), W(m0, sl + 8)), S(W(m0, sl + 0x22)), S(W(m0, sl + 0x26)))
A.assign(0x7E0000 + sl + 10, '<u2', 0xFFFF); prev = {s: W(m0, s) for s in range(0x0E00, 0x17BD, 2)}
R = [(0x0E72 - 0x3A * 40, 0x0E72), (0x0E72, 0x17BD)]; old = {}
for f in range(80):
    e.step([]); m = M()
    for a, b in R:
        for s in range(a, b, 0x3A):
            h = W(m, s)
            if h >= 0x8000 and old.get(s) is None and f: print('f', f, '枠 %04X 処理 %04X' % (s, h), S(W(m, s + 0x22)) - S(W(m0, sl + 0x22)), S(W(m, s + 0x26)) - S(W(m0, sl + 0x26)))
            old[s] = h if h >= 0x8000 else None
N = lambda m, i: m[0x12B92 + i] | (m[0x11312 + (i >> 3)] >> (i & 7) & 1) << 8
D = [(i % 112, i // 112, N(m0, i), N(m, i)) for i in range(112 * 64) if m0[0x12B92 + i] != m[0x12B92 + i]]
print('替わったます（横, 縦, 前の番号, 後の番号。番号の 0x100 の印は並びが未確認なので下 8 ビットで見る）', len(D)); print([(x, y, a & 255, b & 255) for x, y, a, b in D])
