# レイノス2：物の中心から真下の地面までの px を、原作の地形の引き方（$06030064 と同じ：属性の窓 $060FB800、形の表 $002D1000）で毎 f 測る（検証 454 章）
# 使い方：python3 romtools/scratch/verify/l2floorgap.py 状態 処理の始め 終わり（16 進） [f 数]   状態は saturn_save の名前（.st なし）
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, lo, hi = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16); N = int(sys.argv[4]) if len(sys.argv) > 4 else 600
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); s16 = lambda v: v - 65536 if v & 32768 else v
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def terr(x, y):   # x・y：絶対の px。形の表の値（0＝空き、窓の外は -1）
    cx, cy = x - (L(0x0602F998) << 0), y
    a, b = x - L(0x0602F998), y - L(0x0602F99C)
    if not (0 <= a < 2048 and 0 <= b < 1024): return -1
    p = 0x060FB800 + ((x >> 3) & 0xFE) + ((y << 4) & 0x3F00); at = e.peek8(p + 1)
    if at & 128: return 0
    t = e.peek8(p); px, py = x & 15, y & 15
    if t & 64: py = 15 - py
    if t & 32: px = 15 - px
    return e.peekL8(0x002D1000 + ((t & 31) << 8) + py * 16 + px)
H = collections.defaultdict(collections.Counter); seq = {}
for f in range(N):
    e.run(1); ox, oy = L(0x060189FC), L(0x06018A00)
    for n in range(4, 200):
        b = 0x06018824 + 120 * n; h = L(b + 4)
        if not lo <= h < hi: seq.pop(n, None); continue
        x, y = (ox + e.peek16(b + 0x20) >> 4), (oy + e.peek16(b + 0x22) >> 4); g = next((d for d in range(0, 200) if terr(x, y + d) > 0), None); H['%08X' % h][g] += 1
        q = (h, g); o = seq.get(n)
        if o and o[0] != h: print('f', f, '枠', n, '%08X→%08X' % (o[0], h), '地面まで', o[1], '→', g)
        seq[n] = q
for h in sorted(H): print(h, H[h].most_common(8))
