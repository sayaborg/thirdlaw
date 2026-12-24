# レイノスの実機：右と跳びだけで進み（sameplay.py の path と同じ入力）、敵の種類（出た時の処理の番地）ごとに「出た数・画面に居た f・撃った弾・弾の居た f」を、くじの種ごとに足して並べる（検証 600 章）。使い方：python3 lywhohit.py 状態 [f 数 1800] [種の数 5]
import sys, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
s16 = lambda v: v - 65536 if v > 32767 else v; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; K = int(sys.argv[3]) if len(sys.argv) > 3 else 5; C = collections.defaultdict(lambda: [0, 0, 0, 0]); D = open('assets/original/romdata/states/leynos/' + sys.argv[1], 'rb').read(); e = Emu('l')
for sd in range(1, K + 1):
    e.load(D); e.data.update_ram(); live = {}; sh = {}; f = 0; clk = None; dead = 0
    for a in (0x805E, 0x8062): e.data.memory.assign(0xFF0000 + a, '>u4', sd * 0x9E3779B1 & 0xFFFFFFFF)
    while f < N and dead < 3000:
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); m = mem(e); c = w16(m, 0x8076)
        if c == clk: dead += 1; continue
        clk = c; f += 1; P = lambda s: (s16(w16(m, s + 0xC)), s16(w16(m, s + 8)))
        for s in range(0xB1E8, 0xB710, 0x2C):
            h = w16(m, s)
            if not h: live.pop(s, None); continue
            if s not in live: live[s] = '%04X' % h; C[live[s]][0] += 1
            x, y = P(s); C[live[s]][1] += -8 <= x < 328 and -8 <= y < 232
        for s in range(0xACC0, 0xB030, 0x2C):   # 敵の山なりの弾 $6FE4 は、自機の弾の枠（$ACC0〜）に出る
            h = w16(m, s)
            if not h or s < 0xAE78 and h != 0x6FE4: sh.pop(s, None); continue
            if s not in sh:
                q = min(live, key=lambda t: abs(P(t)[0] - P(s)[0]) + abs(P(t)[1] - P(s)[1]), default=None); sh[s] = (live[q] if q else '-') + ' 弾 %04X' % h; C[sh[s]][2] += 1
            C[sh[s]][3] += 1
print(sys.argv[1], '種', K, '[出た数, 画面に居た f, 撃った弾, 弾の居た f]'); [print('  ', k, v) for k, v in sorted(C.items())]
