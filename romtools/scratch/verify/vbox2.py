"""検証 190：ヴァルケンの砲台（種類 0A、箱 $83:9301）と箱（種類 0E、$83:CDD0）が実で出ているかと、その ＋08（箱）・耐久を見る。python3 vbox2.py 状態…"""
import sys, struct, glob, os
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
S = '/home/user/thirdlaw/assets/original/romdata/states/'
e = Emu('v'); rd = lambda r, a: struct.unpack_from('<H', r, a)[0]
want = {0x9301: '種類 0A 砲台', 0xCDD0: '種類 0E 箱', 0x8014: '32×32'}
for st in sys.argv[1:]:
    e.load(open(S + st, 'rb').read()); got = {}
    for f in range(900):
        e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
        e.step(['RIGHT'] if f % 50 < 40 else []); r = e.ram()[0x7e0000]
        for s in range(0x600, 0x1A00, 2):
            if rd(r, s + 2) in (0x8283, 0x8483) and rd(r, s) and rd(r, s + 8) in (0x9301, 0xCDD0):
                k = (rd(r, s), rd(r, s + 8))
                if k not in got: got[k] = (f, s, rd(r, s + 0x0A)); print(st, 'f', f, '枠 %X 処理 %X 箱 $83:%X %s 耐久 %d' % (s, k[0], k[1], want[k[1]], rd(r, s + 0x0A)))
