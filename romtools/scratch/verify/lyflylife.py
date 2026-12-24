# レイノス：宙を飛ぶ物（既定は跳ねる敵 $3060・$3148）が、出てから居なくなるまでの f と、消えた時の画面の横を数える（検証 630 章。試作は lyhoplife_proto.js）
# 使い方：python3 lyflylife.py 処理,処理… f の数 状態…   5 面目は、待つ味方（$4298）を自機へ運んで合流させる。自機は動かず、耐久は 16、調べる物の耐久も始めの値に保つ
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
HS = {int(h, 16) for h in sys.argv[1].split(',')}; N = int(sys.argv[2])
for st in sys.argv[3:]:
    e = emu(); e.load(open(D + st + '.bin', 'rb').read()); e.step([]); live = {}; out = []; clk = None; n = 0; talk = 0
    def put(a, v, k=2):
        for i in range(k): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (k - 1 - i))) & 255)
    for f in range(4 * N):
        e.step([['A'], ['B'], ['C'], ['START']][f // 8 % 4] if talk and f % 8 < 4 else []); m = mem(e); put(0xB044, 16, 1); talk = w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000; c = w16(m, 0x8076)
        for a in range(0xB05C, 0xB558, 0x2C):
            if w16(m, a) == 0x4298:
                for k in (8, 12): put(a + k, w16(m, 0xB030 + k))
        if c == clk: continue
        clk = c; n += 1
        if n >= N: break
        for a in range(0xB05C, 0xB710, 0x2C):
            if w16(m, a) in HS: q = live.setdefault(a, [n, 0, m[a + 0x14]]); q[1] = s16(w16(m, a + 12)); put(a + 0x14, q[2], 1)
            elif a in live: q = live.pop(a); out.append((n - q[0], q[1]))
    print(st, '時計 f', n, '機', len(out), '[居た f, 最後の横]', ' '.join('%d,%d' % o for o in sorted(out)))
