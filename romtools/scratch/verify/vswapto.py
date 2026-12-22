# ヴァルケン：LASER・PUNCH・MISSILE へ替えて、替わったあとに Y を押し直した時の最初の 1 発（検証 375 章）。弾の枠 $112A〜・光の線の枠 $10F0〜・力 $005E・たまり $0062 を見る
# 使い方：python3 romtools/scratch/verify/vswapto.py 状態 前の武器 後の武器 [hold]（hold：替える間も Y を押し続ける）
import sys; sys.path[:0] = ['romtools']
from emu import Emu
st, A, B = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); H = len(sys.argv) > 4; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def P(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
def st_(k): P(0x14D4, 200); e.step(k)
for i in range(5): P(0x66 + 2 * i, int(i in (A, B)))
n = 0
while W(0x1974) != A and n < 400: st_(['X'] if n % 25 == 0 else []); n += 1
for i in range(5): P(0x5C + 2 * i, 40)
for _ in range(90): st_([])
for f in range(12): st_(['Y'] if H or f < 2 else [])
own = lambda: {a: W(a) for a in range(0x10F0, 0x1286, 0x3A) if W(a)}
old = own(); t = None; k = 0; c = 0
for f in range(160):
    st_((['X'] if f < 2 else []) + (['Y'] if H or (t is not None and (f - t) % 6 < 3) else [])); w = W(0x1974)
    if t is None and w == B: t = f; print(st, A, '→', B, '押し続け' if H else '替わってから押し直す', '働く番号が替わった f', f, '込め $198E', W(0x198E), '力', W(0x5E), 'たまり', W(0x62), '残る弾', len(own()))
    o = own(); new = [('%X:%04X' % (a, v)) for a, v in o.items() if old.get(a) != v]
    if t is not None and new and c < 4: c += 1; print('   替わってから', f - t, 'f 新しい弾', new, '威力', [W(int(q.split(':')[0], 16) + 0xA) for q in new], '込め', W(0x198E), '力', W(0x5E), 'たまり', W(0x62))
    old = o
if t is None: print(st, A, '→', B, '替わらない：選んだ番号', W(0x1F0), '働く番号', W(0x1974), '残る弾', own(), '$197E %04X $1986 %04X' % (W(0x197E), W(0x1986)))
