# レイノスの実機：山なりの弾 $6FE4 が 1 f に何発ずつ出るか、同じ所に重なって出たか、出した物はどれかを数える（検証 600 章）。使い方：python3 lylobpair.py 状態 [種の数 5] [f 数 1800]
import sys, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
s16 = lambda v: v - 65536 if v > 32767 else v; C = collections.Counter(); e = Emu('l'); D = open('assets/original/romdata/states/leynos/' + sys.argv[1], 'rb').read()
for sd in range(1, (int(sys.argv[2]) if len(sys.argv) > 2 else 5) + 1):
    e.load(D); e.data.update_ram(); old = {}
    for a in (0x805E, 0x8062): e.data.memory.assign(0xFF0000 + a, '>u4', sd * 0x9E3779B1 & 0xFFFFFFFF)
    for f in range(int(sys.argv[3]) if len(sys.argv) > 3 else 1800):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); m = mem(e); P = lambda s: (s16(w16(m, s + 12)), s16(w16(m, s + 8)))
        now = {s: w16(m, s) for s in range(0xACC0, 0xAE78, 0x2C)}; G = collections.defaultdict(list)
        for s, h in now.items():
            if h == 0x6FE4 and old.get(s) != h: G[P(s)].append(s)
        foes = [(s, w16(m, s)) for s in range(0xB1E8, 0xB710, 0x2C) if w16(m, s)]
        for p, L in G.items():
            near = sorted((abs(P(s)[0] - p[0]) + abs(P(s)[1] - p[1]), '%04X' % h, m[s + 0x15], m[s + 0x16]) for s, h in foes)[:1]; d, h, k15, k16 = near[0] if near else (0, '-', 0, 0); C[(h, '同じ所に %d 発' % len(L), '物は 1 つ' if sum(abs(P(s)[0] - p[0]) + abs(P(s)[1] - p[1]) <= d + 2 for s, _ in foes) < 2 else '物も重なる')] += 1
        old = now
print(sys.argv[1], dict(C))
