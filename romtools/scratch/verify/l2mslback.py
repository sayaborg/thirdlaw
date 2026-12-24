"""レイノス2 の敵の誘導弾 3 つの大きさ（絵 0x73380・0x733C0・0x73420）で、噴射の光（0x73480〜）と煙の始めのコマ（0x73700、宇宙の任務は 0x76700）が、弾の中心から軸に沿って何 px 後ろに出るかを数える（検証 508.2 の【未】の続き）。使い方：python3 l2mslback.py 状態 [f] [押すボタン …]"""
import sys, gzip, glob, collections, math; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
e = Sat(); e.run(2); mid = lambda q: tuple(sum(p[i] for p in q['xy']) / 4 for i in (0, 1)); MSL = (0x73380, 0x733C0, 0x73420)
st, n, keys = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
e.load(gzip.open(glob.glob('assets/original/romdata/states/**/%s.st.gz' % st, recursive=True)[0]).read()); e.run(2); D = collections.defaultdict(collections.Counter); mc = collections.Counter()
for f in range(n):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(keys if f % 40 < 30 else [k for k in keys if k in ('LEFT', 'RIGHT')])
    if f % 2: continue
    z = e.peek16(0x06018A14) / 256; C = [q for q in cmds(parse(e.save())[0]) if q['cmd'] <= 2 and len(q['xy']) == 4]; M = [q for q in C if q['src'] in MSL]
    for q in M: mc[hex(q['src'])] += 1
    for q in C:
        kind = '光' if 0x73480 <= q['src'] < 0x73700 else '煙' if q['src'] in (0x73700, 0x76700) else None
        if not kind or not M: continue
        x, y = mid(q); d, i = min((math.dist(mid(k), (x, y)), i) for i, k in enumerate(M)); k = M[i]
        if d / z < 30: a, b = k['xy'][:2]; L = math.dist(a, b) or 1; X, Y = mid(k); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); D[hex(k['src']), kind][round(((x - X) * u[0] + (y - Y) * u[1]) / z)] += 1
print(st, dict(mc), {k: v.most_common(5) for k, v in sorted(D.items())})
