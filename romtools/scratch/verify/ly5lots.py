# レイノス 5 面目：合流のあと N f に出た敵を、処理ごとに 数・画面に居た f・居た長さ で数える（検証 630 章。試作は ly5lots_proto.js）
# 使い方：python3 ly5lots.py 始めにずらす f [N 3000]。味方を自機へ運んで合流させ、自機は動かず、耐久を 16 に保つ
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
D0 = int(sys.argv[1]); N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; e = emu(); e.load(open(D + 'st_stage5_play.bin', 'rb').read()); e.step([])
def put(a, v, n=2):
    for i in range(n): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (n - 1 - i))) & 255)
for f in range(D0): e.step([]); put(0xB044, 16, 1)
met = 0; live = {}; C = collections.Counter(); S = collections.Counter(); T = collections.defaultdict(list); clk = None; n = 0; talk = 0; full = 0; wait = {}
for f in range(20000):
    e.step([['A'], ['B'], ['C'], ['START']][f // 8 % 4] if talk and f % 8 < 4 else []); m = mem(e); put(0xB044, 16, 1); talk = w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000
    if not met:
        for a in range(0xB05C, 0xB558, 0x2C):
            if w16(m, a) == 0x4298:
                for k in (8, 12): put(a + k, w16(m, 0xB030 + k))
            if w16(m, a) == 0x4332: met = 1
        continue
    c = w16(m, 0x8076)
    if c == clk: continue
    clk = c; n += 1; k = 0
    for a in range(0xB1E8, 0xB710, 0x2C):
        h = w16(m, a)
        if not h:
            if a in live: q = live.pop(a); T[q[0]].append(n - q[1])
            continue
        k += 1
        if a not in live: live[a] = ('%X' % h, n); C['%X' % h] += 1
        x, y = s16(w16(m, a + 12)), s16(w16(m, a + 8))
        if 0 <= x < 320 and 0 <= y < 224: S[live[a][0]] += 1
    full += k
    if n >= N: break
print('ずらし', D0, '敵の枠の平均 %.1f' % (full / n), ' '.join('%s 数%d 画面%d 長さ%s' % (h, C[h], S[h], sorted(T[h])[len(T[h]) // 2] if T[h] else '-') for h in sorted(C, key=lambda h: -C[h])[:9]))
