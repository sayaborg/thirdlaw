# ヴァルケン：自機の MISSILE（段は環境変数 LV）の速度 ＋18〜＋1E（16.16）を毎 f 読み、1 f の加速を出す（検証 591 章）。使い方：python3 vmsacc.py 状態 [足すボタン …]
import sys, math; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); M = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: m[a] | m[a + 1] << 8
S = lambda m, a: ((W(m, a) | W(m, a + 2) << 16) ^ 0x80000000) - 0x80000000
import os; LV = int(os.environ.get('LV', 0))   # LV：MISSILE の段（1〜3）
def poke(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v)
e.load(b); e.step([]); [poke(0x66 + 2 * i, LV if i == 2 else 0) for i in range(5)]; n = 0
while W(M(), 0x1F0) != 2 and n < 6: e.step(['X']); [e.step([]) for _ in range(40)]; n += 1
[e.step(sys.argv[2:]) for _ in range(40)]; poke(0x60, 40); L = {}; H = {}
for f in range(200):
    poke(0x14D4, 200); e.step(['Y'] + sys.argv[2:]); m = M()
    for s in range(0x112A, 0x1286, 0x3A):
        h = W(m, s); q = L.get(s)
        if h: L[s] = (S(m, s + 0x18) / 65536, S(m, s + 0x1C) / 65536, W(m, s + 0x28), h); H.setdefault(s, []).append((f,) + L[s] + ((m[s + 0x22] | m[s + 0x23] << 8), W(m, s + 0x26)))
for s, h in H.items():
    print(hex(s), [hex(x) for x in sorted({q[4] for q in h})]); p = None
    for q in h[:14]: print('  f', q[0], '速度', round(q[1], 4), round(q[2], 4), '向き', q[3], '画面', q[5], q[6], '' if not p else '1 f の差 %.4f' % math.hypot(q[1] - p[1], q[2] - p[2])); p = q
    break
