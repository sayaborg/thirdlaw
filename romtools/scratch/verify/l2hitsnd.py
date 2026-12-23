"""レイノス2：武器を下（地面）か前へ撃ち続け、弾が当たる時に頼まれる効果音の番号を数える（試作 458。頼みの見方は l2weaponsnd.py と同じ）
  python3 -W ignore romtools/scratch/verify/l2hitsnd.py 状態 向き（DOWN・UP・-） 武器の番号…"""
import sys, gzip, json, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
D = 'assets/original/romdata/'; R = json.load(open(D + 'leynos2/weapon_rows.json')); N = json.load(open(D + 'leynos2/weapon_names.json'))
st, d, ks = sys.argv[1], sys.argv[2], sys.argv[3:]; e = Sat(); e.run(2); B = gzip.open(D + 'states/leynos2/' + st + '.st.gz').read(); S = 0x060FB600 + 128
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def run(keys, n):
    F = []
    for f in range(n):
        for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)
        e.step(keys(f))
        for c in range(8):
            v = e.peek16(0x06004DB4 + 4 * c)
            if v != 0x28: F.append((f, '%02X' % v))
    return F
for k in ks:
    e.load(B); e.run(2)
    for i, v in enumerate(R[k]): P16(S + 2 * i, (int(k) << 8 | v & 255) if i == 0 else v)
    a = [] if d == '-' else [d]; run(lambda f: a, 60); F = run(lambda f: a + (['B'] if f % 40 < 20 else []), 240)
    print(k, N[k] if isinstance(N, dict) else N[int(k)], dict(collections.Counter(q[1] for q in F)), F[:10], flush=True)
