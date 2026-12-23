# レイノス：決めた処理の敵を倒して、残骸の道すじ（地図の px）を書く（検証 455 章）。使い方：python3 -W ignore lywreck.py 状態 処理 倒す f 間
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
st, H, K, N = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4]); e = emu(); e.load(open(D + st + '.bin', 'rb').read()); s = lambda v: v - 65536 if v & 32768 else v; T = None
for f in range(K + 260):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); m = mem(e); pos = lambda a: (s(w16(m, a + 0xC)) + w16(m, 0xF096), s(w16(m, a + 8)) + w16(m, 0xF098))
    if T is None and f >= K and w16(m, 0x8076) & 3 == 0 + int(sys.argv[5] if len(sys.argv) > 5 else 0):
        c = [a for a in SLOTS if w16(m, a) == H and 0 <= s(w16(m, a + 0xC)) < 320 and 0 <= s(w16(m, a + 8)) < 200]
        if c: T, k = c[0], f; p0 = pos(T); print('倒す f', f, '地図', p0, '画面の縦', s(w16(m, T + 8))); e.data.memory.assign(0xFF0000 + T + 0x14, '|u1', 0xFF)
    elif T and (f - k) % N == 0:
        if not w16(m, T): print('＋%d 消えた' % (f - k)); break
        p = pos(T); print('＋%d' % (f - k), '処理 %04X' % w16(m, T), '横 %+d 縦 %+d' % (p[0] - p0[0], p[1] - p0[1]), '＋14', w16(m, T + 0x14) >> 8)
    e.step([])
