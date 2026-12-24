# レイノスの実機：くじが当たった回数（出やすさより小さい乱数）と、出た敵・味方の数を、くじの種を替えて数える（検証 600 章）。面の時計が進んだ f だけ数える。使い方：python3 lylotcount.py 状態 始めの種 種の数 [f 数 1800]
import sys, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
import random
D = open('assets/original/romdata/states/leynos/' + sys.argv[1], 'rb').read(); e = Emu('l'); N = int(sys.argv[4]) if len(sys.argv) > 4 else 1800; C = collections.Counter(); hit = 0; exp = 0.0; full = 0
def nxt(x):   # $88A0
    x = x * 41 & 0xFFFFFFFF; s = ((x >> 16) + (x & 65535)) & 65535; return s << 16 | x >> 16, s
for sd in range(int(sys.argv[2]), int(sys.argv[2]) + int(sys.argv[3])):
    e.load(D); e.data.update_ram(); R = random.Random(sd); live = set(); f = dead = 0; clk = None
    for a in (0x805E, 0x8062): e.data.memory.assign(0xFF0000 + a, '>u4', R.getrandbits(32) | 1)
    m = mem(e)
    while f < N and dead < 3000:
        x = w16(m, 0x8062) << 16 | w16(m, 0x8064); r = w16(m, 0xF0BC)
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); m = mem(e); c = w16(m, 0x8076)
        if c == clk: dead += 1; continue
        clk = c; f += 1; y = w16(m, 0x8062) << 16 | w16(m, 0x8064)
        if r:
            t = r + w16(m, 0xF0BE); exp += t / 65536; n, s = nxt(x or 0x2A6D365A); hit += y == n and s < t
        full += all(w16(m, s) for s in range(0xB1E8, 0xB1E8 + 0x2C * 10, 0x2C))
        now = {s for s in range(0xB05C, 0xB710, 0x2C) if w16(m, s)}
        for s in now - live: C[('敵 ' if s >= 0xB1E8 else '味 ') + '%04X' % w16(m, s)] += 1
        live = now
print(sys.argv[1], '種の数', sys.argv[3], '当たり 見こみ %.1f 実 %d' % (exp, hit), '枠 10 個が埋まった f', full, dict(sorted(C.items())))
