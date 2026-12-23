# レイノス：自機を敵の枠の物に 1 つずつ重ね続け、処理の番地（段）ごとに自機の傷を集める（検証 479 章）。弾の枠は触らず、重ねない時の傷（基準）も同じ f 数で数える。
# 使い方：python3 romtools/scratch/verify/ltouchall.py f数 状態…（状態の名前は .bin なし）
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, s16, D, SLOTS
N = int(sys.argv[1]); e = emu(); R = collections.defaultdict(lambda: [0, collections.Counter(), ''])
def put(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); cur = 0
    for f in range(N):
        m = mem(e); L = [s for s in SLOTS if w16(m, s) and 8 < s16(w16(m, s + 0xC)) < 312 and 8 < s16(w16(m, s + 8)) < 216]
        s = L[(f // 20) % len(L)] if L else None
        if s: put(0xB03C, s16(w16(m, s + 0xC))); put(0xB038, s16(w16(m, s + 8)))
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); h = w16(m, s) if s else 0; e.step([])
        d = 100 - int(mem(e)[0xB044]); q = R[h]; q[0] += 1
        if d > 0: q[1][d] += 1; q[2] = q[2] or '%s f%d' % (st, f)
for h, q in sorted(R.items()): print('%04X' % h, q[0], dict(q[1]) or '傷なし', q[2])
