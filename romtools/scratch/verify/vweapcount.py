# ヴァルケン：5 つの武器を 3 つのレベルで 600 f 押し続け（PUNCH は 40 f おきに押す）、生まれた弾（枠 $112A〜）の f と間を直に数える（検証 420 章）
#  使い方：python3 romtools/scratch/verify/vweapcount.py 状態 武器の番号…
import sys; sys.path[:0] = ['romtools']
from collections import Counter
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
N = ['VULCAN', 'LASER', 'MISSILE', 'PUNCH', 'NAPALM']
for wp in map(int, sys.argv[2:]):
    for L in (1, 2, 3):
        e.load(b); e.step([]); own = lambda: [poke(0x66 + 2 * i, L if i in (wp, 0) else 0) for i in range(5)]; own(); n = 0
        while W(0x1F0) != wp and n < 6: e.step(['X']); [e.step([]) for _ in range(40)]; n += 1
        own(); [e.step([]) for _ in range(60)]; old = {}; born = []; pw = []; h = set(); q0 = W(0x5C + 2 * wp)
        for f in range(600):
            e.step((['Y'] if f % 40 < 3 else []) if wp == 3 else ['Y']); cur = {a: (W(a), W(a + 0x22), W(a + 0x26)) for a in range(0x112A, 0x1286, 0x3A)}
            for a, c in cur.items():
                o = old.get(a, (0, 0, 0))
                if c[0] and (o[0] == 0 or abs(c[1] - o[1]) > 30 and abs(c[1] - W(0x14EC)) < 48): born.append(f); h.add('%04X' % c[0])
            old = cur; v = W(0x5C + 2 * wp)
            if v != q0: pw.append((f, v)); q0 = v
        g = Counter(b - a for a, b in zip(born, born[1:]))
        print(N[wp], 'L%d' % L, W(0x1F0) == wp, '弾', len(born), '始め', born[:16], '間', g.most_common(7), '力・弾の動き', pw[:14], '処理', sorted(h), flush=True)
