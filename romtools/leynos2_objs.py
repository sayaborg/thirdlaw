"""レイノス2：状態ファイルの物体の表（物体 0〜112）を出す（解析 53）。位置は自機からの相対（＋20・＋22、1/16 px、0x4000 が自機）。自機の位置（$06018960 の ＋9C・＋A2）を足すと地図の上の位置。
  python3 romtools/leynos2_objs.py <状態ファイル（.st か .st.gz）> [進めるフレーム数]"""
import sys, os, gzip
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824; P = 0x06018960
st = sys.argv[1]; data = open(st, 'rb').read()
if st.endswith('.gz'): data = gzip.decompress(data)
e = Sat(); e.run(2); e.load(data); e.run(1)
for k in range(int(sys.argv[2]) if len(sys.argv) > 2 else 0): e.step([])
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
print('player', L(P + 0x9C) / 16, e.peek16(P + 0xA2) / 16, 'stage %08X' % L(0x0601FDB8), 'lim', [L(0x060202E0 + 4 * i) / 16 - 1024 for i in range(4)], 'made', e.peek8(0x0602F9CF), 'sec', e.peekL8(0x002FFC4C))
for n in range(0, 113):
    a = OT + 120 * n
    if L(a + 4) == 0 and L(a) == 0: continue
    print(n, '+0 %08X +4 %08X' % (L(a), L(a + 4)), 'rel %.1f %.1f' % (s16(e.peek16(a + 0x20)) / 16 - 1024, s16(e.peek16(a + 0x22)) / 16 - 1024), 'hp', s16(e.peek16(a + 0x1C)), '+16 %04X +15 %02X +2 %02X' % (e.peek16(a + 0x16), e.peek8(a + 0x15), e.peek8(a + 2)))
