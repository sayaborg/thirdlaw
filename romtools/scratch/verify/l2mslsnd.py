# レイノス2：誘導弾を X の枠（$060FB600）と B の枠（＋128）に入れて撃ち、頼まれた音を数える（検証 519 章）。使い方：python3 -W ignore romtools/scratch/verify/l2mslsnd.py 番号…
import sys, gzip, json, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
R = json.load(open('assets/original/romdata/leynos2/weapon_rows.json')); N = json.load(open('assets/original/romdata/leynos2/weapon_names.json'))
e = Sat(); e.run(2); B = gzip.open('assets/original/romdata/states/leynos2/l2_m1_enemy.st.gz').read()
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for k in sys.argv[1:]:
    for base, key in ((0, 'Y'), (64, 'X'), (128, 'B')):
        e.load(B); e.run(2); old = e.peek16(0x060FB600 + base)
        for i, v in enumerate(R[k]): P16(0x060FB600 + base + 2 * i, (int(k) << 8 | v & 255) if i == 0 else v)
        C = collections.Counter(); first = {}
        for f in range(150):
            for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)
            e.step([key] if f % 50 < 30 else [])
            for c in range(8):
                v = e.peek16(0x06004DB4 + 4 * c)
                if v != 0x28: C['%02X' % (v & 255)] += 1; first.setdefault('%02X' % (v & 255), f)
        print(k, N.get(k) if isinstance(N, dict) else N[int(k)], key, 'もと %04X' % old, dict(C), first, flush=True)
