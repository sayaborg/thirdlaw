# レイノス2：試合 4 人目の投げる物（$060A7674）が、中心から地面まで何 px の所で着いたことになるか（検証 455 章。投げる所の入れ方は l2d4hit.py、地形の引き方は l2floorgap.py と同じ）
# 使い方：python3 l2d4land.py 状態 f数
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, N = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1); O = 0x06018824; M = O + 360; B = O + 120 * 112
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def w(a, v, n=2):
    for i in range(n): e.poke8(a + i, v >> 8 * (n - 1 - i) & 255)
def terr(x, y):
    a, b = x - L(0x0602F998), y - L(0x0602F99C)
    if not (0 <= a < 2048 and 0 <= b < 1024): return -1
    p = 0x060FB800 + ((x >> 3) & 0xFE) + ((y << 4) & 0x3F00)
    if e.peek8(p + 1) & 128: return 0
    t = e.peek8(p); px, py = x & 15, y & 15
    if t & 64: py = 15 - py
    if t & 32: px = 15 - px
    return e.peekL8(0x002D1000 + ((t & 31) << 8) + py * 16 + px)
while e.peek16(0x06018A58) & 0x200:
    for i in range(20): e.step(['START'] if i < 10 else [])
last = -999; on = {}
for f in range(N):
    w(M + 0x1C, 700)
    if f - last > 300 and L(B) == 0x060A60DC and e.peek16(B + 16) == 0: w(B - 36 + 28, 0x060A5E18, 4); last = f
    ox, oy = L(0x060189FC), L(0x06018A00)
    for n in range(4, 220):
        b = O + 120 * n; h = L(b + 4)
        if h == 0x060A7674:
            w(b + 0x1C, 5); x, y = ox + e.peek16(b + 0x20) >> 4, oy + e.peek16(b + 0x22) >> 4; g = next((d for d in range(200) if terr(x, y + d) > 0), None); on.setdefault(n, []).append((g, e.peek16(b + 0x12)))
        elif n in on: q = on.pop(n); print('f', f, '枠', n, '出てから', len(q), 'f 地面まで px と縦の速さ（1/16 px）の終わり 5 f', q[-5:], '次の処理 %08X' % h)
    e.step([])
