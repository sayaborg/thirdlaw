# 敵の弾が、画面の中で時間切れで消えるか（検証 589 章）。状態ごとに自機を遠くへ置けないので、消えた時の年齢・画面の位置・自機との差を、処理の番地ごとに並べる。
#  使い方：python3 shotage.py v|l 状態…   画面の中で、いつも同じ年齢で消える番地が「時間の限り」の候補。
import sys, collections; sys.path.insert(0, 'romtools')
g = sys.argv[1]; R = collections.defaultdict(list)
if g == 'v':
    from emu import Emu
    e = Emu('v'); D = 'assets/original/romdata/states/'; SL = range(0x1286, 0x1578, 0x3A); get = lambda: bytes(e.ram()[0x7E0000])
    W = lambda m, a: m[a] | m[a + 1] << 8; S = lambda m, a: (W(m, a) ^ 0x8000) - 0x8000; keep = lambda: e.data.memory.assign(0x7E14D4, '<u2', 256)
    pos = lambda m, s: (S(m, s + 0x22), S(m, s + 0x26)); me = lambda m: (S(m, 0x14CA + 0x22), S(m, 0x14CA + 0x26)); inside = lambda p: 4 < p[0] < 252 and 4 < p[1] < 220
else:
    from leynos_watch import emu, mem, w16, s16, D
    e = emu(); SL = range(0xAE78, 0xB3A0, 0x2C); get = lambda: mem(e); W = lambda m, a: w16(m, a) & 0xFFFF; S = lambda m, a: (W(m, a) ^ 0x8000) - 0x8000; keep = lambda: e.data.memory.assign(0xFFB044, '|u1', 16)
    pos = lambda m, s: (S(m, s + 0xC), S(m, s + 0xE)); me = lambda m: (S(m, 0xB03C), S(m, 0xB03E)); inside = lambda p: -22 < p[0] < 342 and -22 < p[1] < 198
for st in sys.argv[2:]:
    try: e.load(open(D + st + '.bin', 'rb').read())
    except Exception as x: print(st, 'なし'); continue
    L = {}
    for f in range(900):
        keep(); e.step(['LEFT'] if f // 90 % 4 == 1 else ['RIGHT'] if f // 90 % 4 == 3 else []); m = get(); P = me(m)
        for s in SL:
            h = W(m, s); q = L.get(s)
            if q and (h == 0 or abs(pos(m, s)[0] - q[2][0]) > 40):
                if inside(q[2]): R[q[3]].append((f - q[0], q[2], (q[2][0] - P[0], q[2][1] - P[1]), st))
                L.pop(s); q = None
            if h: L[s] = (q[0] if q else f, h, pos(m, s), q[3] if q else h)
for h, v in sorted(R.items()):
    a = collections.Counter(t[0] for t in v if abs(t[2][0]) > 20 or abs(t[2][1]) > 30)
    if a: print('%04X' % h, '自機から離れて消えた', sum(a.values()), '年齢', a.most_common(6), '例', [t[1:] for t in v if abs(t[2][0]) > 20][:2])
