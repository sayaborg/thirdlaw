# 検証 508：l2msljet.py と同じ数え方で、自機を QZ のそばに置き続ける（左右のボタンで追う）。使い方：python3 l2qzmsljet.py l2_begin_m7
"""検証 502：レイノス2 の誘導弾に付く噴射の光（VDP1 の絵 0x73480〜0x73680 の 5 枚）を、状態ごとに、続く f・休む f・色・誘導弾の中心からの後ろへの px で数える。使い方：python3 l2msljet.py 状態 …"""
import sys, gzip, glob, collections, math; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
TX=999; z0=[]; e = Sat(); e.run(2); mid = lambda q: tuple(sum(p[i] for p in q['xy']) / 4 for i in (0, 1)); MSL = {0x73380: 16, 0x733C0: 24, 0x73420: 24}
for st in sys.argv[1:]:
    e.load(gzip.open(glob.glob('assets/original/romdata/states/**/%s.st.gz' % st, recursive=True)[0]).read()); e.run(2); N = collections.Counter(); D = collections.defaultdict(collections.Counter); col = collections.Counter(); mc = 0
    for f in range(1300):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); z0=[q for q in cmds(parse(e.save())[0]) if q['src']==0x30340] if f%2==0 else z0; TX=mid(z0[0])[0] if z0 else TX; e.step(['RIGHT','B'] if TX>200 else ['LEFT','B'] if TX<120 else []); z = e.peek16(0x06018A14) / 256; C = [q for q in cmds(parse(e.save())[0]) if q['cmd'] <= 2 and len(q['xy']) == 4]; M = [q for q in C if q['src'] in MSL]; mc += len(M)
        for q in C:
            if not 0x73480 <= q['src'] < 0x73700 or not M: continue
            x, y = mid(q); d, k = min((math.dist(mid(k), (x, y)), i) for i, k in enumerate(M)); k = M[k]
            if d / z < 24: N[(q['src'] - 0x73480) // 0x80] += 1; col['%X' % q['colr']] += 1; a, b, c, h = k['xy']; L = math.dist(a, b) or 1; u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); X, Y = mid(k); D[MSL[k['src']]][round(((x - X) * u[0] + (y - Y) * u[1]) / z)] += 1
    print(st, '誘導弾の絵', mc, '光の絵', sum(N.values()), '割合 %.2f（5/7＝0.71）' % (sum(N.values()) / max(1, mc)), 'コマごと', dict(sorted(N.items())), '色', dict(col), '弾の長さ → 弾の軸に沿った光の中心 px', {k: v.most_common(3) for k, v in D.items()})
