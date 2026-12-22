"""検証 341：ヴァルケン場面 8 のシャトルの部品を順に壊し（耐久を負に書く）、芯が出てからの箱を実機で読んで、弾を置いて当たる範囲を測る。 python3 v8core.py"""
import sys, struct; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc08_play.bin', 'rb').read())
R = lambda: e.ram()[0x7E0000]; W = lambda m, a: m[a] | m[a + 1] << 8; S = lambda m, a: (W(m, a) ^ 0x8000) - 0x8000
def P(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', v >> 8 & 255)
last = None; quiet = 0
for f in range(9000):
    P(0x14D4, 256); e.step(['B'] if f % 24 < 2 else []); m = R()
    L = [(s, W(m, s), W(m, s + 8), S(m, s + 0x22), S(m, s + 0x26)) for s in range(0x1578, 0x17BC, 0x3A) if W(m, s)]
    k = [(hex(a), '%04X' % h, '%04X' % b) for a, h, b, x, y in L]
    if k != last: print(f, W(m, 0x7A), [('%04X' % h, '%04X' % b, x, y, S(m, a + 10)) for a, h, b, x, y in L]); last = k
    if f % 60 == 0:
        t = [a for a, h, b, x, y in L if h == 0xBB5F and b == 0xA861]
        for a in t: P(a + 10, 0xFFFF)
    if W(m, 0x7A) <= 2: break
