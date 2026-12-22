"""検証 352：ヴァルケンの物が枠に入った最初の f の、画面の位置（＋22 横・＋26 縦）と速さ（横 ＋1A.＋18・縦 ＋1E.＋1C）を種類ごとに集める。
 自機は耐久を保つ。 python3 vfirstpos.py 状態 f [押すキー]"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
S, F, K = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(',') if len(sys.argv) > 3 else []
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{S}.bin', 'rb').read())
R = collections.defaultdict(list); prev = {}
for f in range(F):
    e.step(K); m = e.ram()[0x7E0000]; W = lambda a: m[a] | m[a + 1] << 8; s = lambda a: W(a) - 65536 if W(a) & 32768 else W(a)
    for a in range(0x610, 0x1A00, 0x3A):
        h = (W(a), W(a + 2)); live = h[0] >= 0x8000 and h[1] in (0x8283, 0x8483, 0x8282, 0x8484)
        if live and not prev.get(a): R['%04X' % h[0]].append((s(a + 0x22), s(a + 0x26), s(a + 0x1A) + W(a + 0x18) / 65536, s(a + 0x1E) + W(a + 0x1C) / 65536, W(a + 0xA)))
        prev[a] = live
r = lambda l: (lambda u: ','.join('%g' % x for x in u) if len(u) < 5 else '%g〜%g' % (u[0], u[-1]))(sorted(set(round(v, 2) for v in l)))
for h, l in sorted(R.items()): print(S, h, len(l), '横', r([q[0] for q in l]), '縦', r([q[1] for q in l]), '速さ', r([q[2] for q in l]), r([q[3] for q in l]), '耐久', r([q[4] for q in l]))
