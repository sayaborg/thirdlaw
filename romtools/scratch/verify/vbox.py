"""検証 190：ヴァルケンの物の当たりの箱（物の ＋08 が指す $83 の 4 語）を、状態ファイルを並べて組（＋2A）ごとに集める（実）。
  python3 vbox.py [f数]   全部の st_*.bin（ヴァルケン）を f数 だけ進め、毎 f の物の ＋2A・＋08 と箱の 4 語を記録する"""
import sys, struct, glob, os
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu, ROM
S = '/home/user/thirdlaw/assets/original/romdata/states/'
N = int(sys.argv[1]) if len(sys.argv) > 1 else 120
R = open(ROM['v'], 'rb').read()
rom = lambda bank, a: R[(bank & 0x7F) * 0x8000 + (a - 0x8000)]
s16 = lambda v: v - 65536 if v >= 32768 else v
def box(p): return tuple(s16(rom(0x83, p + 2 * i) | rom(0x83, p + 2 * i + 1) << 8) for i in range(4))
e = Emu('v'); rd = lambda r, a: struct.unpack_from('<H', r, a)[0]
seen = {}
for st in sorted(glob.glob(S + 'st_*.bin')):
    try: e.load(open(st, 'rb').read())
    except Exception: continue
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
        e.step([]); r = e.ram()[0x7e0000]
        for s in range(0x600, 0x1A00, 2):
            if rd(r, s + 2) in (0x8283, 0x8483) and rd(r, s):
                k = (rd(r, s + 0x2A), rd(r, s + 8))
                if k not in seen: seen[k] = (os.path.basename(st), f, s)
for (g, p), (st, f, s) in sorted(seen.items()):
    print('組 %04X 箱 $83:%04X %s   %s f%d 枠 %X' % (g, p, box(p) if p >= 0x8000 else '-', st, f, s))
