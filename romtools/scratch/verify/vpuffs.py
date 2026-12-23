# ヴァルケン：自機の武器が出す煙・炎・雲の、出る間・寿命・1 f の動きを、物の枠（＋0 の処理・＋22・＋26 の画面の位置）から測る（検証 390 章）。画面の送りの分は引く。
#  使い方：python3 -W ignore … 武器（2 MISSILE・4 NAPALM） レベル f 数 [撃つ f 数 4]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
import valken_shots as V
k, lv, N, H = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]) if len(sys.argv) > 4 else 4
e = Emu('v'); step = V.arm(e, k, lv); live = {}; done = collections.defaultdict(list)
def look():
    m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    return {s: ('%02X:%04X' % (W(s + 2) & 0xFF if W(s + 2) in (0x8283, 0x8483) else 0, W(s)), S(s + 0x22) + W(s + 0x20) / 65536 + S(0x1C0), S(s + 0x26) + W(s + 0x24) / 65536 + S(0x1C2), W(s + 6)) for s in range(0x0600, 0x1A00, 2) if W(s + 2) in (0x8283, 0x8483) and W(s) > 0x7FFF}, m
old = set(look()[0])
for f in range(N):
    step(['Y'] if f < H else []); q, m = look()
    for s in list(live):
        if s not in q or q[s][0] != live[s]['h']: r = live.pop(s); done[r['h']].append(r)
    for s, (h, x, y, w) in q.items():
        if s in old and s not in live and f == 0: continue
        r = live.setdefault(s, {'h': h, 'f': f, 'p': []}); r['p'].append((x, y, w))
for r in live.values(): done[r['h']].append({**r, 'cut': 1})
for h, L in sorted(done.items()):
    L.sort(key=lambda r: r['f']); D = [b['f'] - a['f'] for a, b in zip(L, L[1:])]; F = [r for r in L if not r.get('cut')]
    print(h, '数', len(L), '出た f', [r['f'] for r in L][:10], '寿命', collections.Counter(len(r['p']) for r in F).most_common(4))
    for r in [r for r in L if len(r['p']) > 3][:9 if len(L) > 7 else 3]: p = r['p']; print('    f%d 地図 %d,%d' % (r['f'], *p[0][:2]), '1 f の動き', [(round(b[0] - a[0], 2), round(b[1] - a[1], 2)) for a, b in list(zip(p, p[1:]))[:3] + list(zip(p, p[1:]))[-2:]], '語', len({q[2] for q in p}))
