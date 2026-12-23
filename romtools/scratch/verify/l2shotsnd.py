"""レイノス2：敵の弾が出た f に頼まれた効果音を、弾の記録の番号（$060390EC から 20 バイトおき）ごとに数える（試作 459。弾の見分けは leynos2_shots.py と同じ）
  python3 -W ignore romtools/scratch/verify/l2shotsnd.py f の数 状態…   → 記録・出た回数・その f に頼まれた番号の回数"""
import sys, gzip, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); M = (0x06035374, 0x06035380)
for st in sys.argv[2:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(2); old = {n: L(OT + 120 * n + 4) in M for n in range(113, 300)}; C = collections.defaultdict(collections.Counter); T = []
    for f in range(int(sys.argv[1])):
        for i, v in enumerate((700 >> 8, 700 & 255)): e.poke8(0x060189A8 + i, v)
        for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
        e.step([]); q = {'%02X' % e.peek16(0x06004DB4 + 4 * c) for c in range(8)} - {'28'}
        new = {n: L(OT + 120 * n + 4) in M for n in range(113, 300)}; R = {L(OT + 120 * n) for n in new if new[n] and not old[n]}; old = new
        if R or q: T.append('%d%s%s' % (f, ''.join('[' + '%X' % (r & 0xFFFF) + ']' for r in sorted(R)), ','.join(sorted(q))))
        for r in R: C['%08X' % r]['回'] += 1; C['%08X' % r].update(q)
    print(st, {k: dict(v.most_common(5)) for k, v in sorted(C.items())}, flush=True)
    if len(sys.argv) < 5: print(' '.join(T))   # 状態 1 つか 2 つなら、f ごとの並びも
