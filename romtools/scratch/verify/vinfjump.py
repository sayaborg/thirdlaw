"""検証 193：ヴァルケンの歩兵（種類 4A・62、組 ＋2A＝$ABEF・$AC1F・$C300）が跳ぶかを実で見る。
  python3 vinfjump.py 状態 f数   毎 f、歩兵の縦の速さ（＋1E の整数）が負になった f（跳んだ f）と、そのときの考える数え ＋12、縦の位置を出す"""
import sys, struct
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
S = '/home/user/thirdlaw/assets/original/romdata/states/'
st, N = sys.argv[1], int(sys.argv[2])
e = Emu('v'); e.load(open(S + st, 'rb').read()); rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; s16 = lambda v: v - 65536 if v >= 32768 else v
SETS = (0xABEF, 0xAC1F, 0xC300); up = {}; seen = set(); low = {}
for f in range(N):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step([]); r = e.ram()[0x7e0000]
    for s in range(0x600, 0x1A00, 2):
        if rd(r, s + 2) in (0x8283, 0x8483) and rd(r, s) and rd(r, s + 0x2A) in SETS:
            if s not in seen: seen.add(s); print('f', f, '歩兵 枠 %X 組 %X 縦 %d' % (s, rd(r, s + 0x2A), s16(rd(r, s + 0x26))))
            vy = s16(rd(r, s + 0x1E)); y = s16(rd(r, s + 0x26))
            if vy < 0 and not up.get(s): print('f%5d 枠 %X 跳んだ 縦の速さ %d 数え ＋12＝%d 縦 %d' % (f, s, vy, rd(r, s + 0x12), y))
            up[s] = vy < 0
print('見た歩兵', len(seen))
