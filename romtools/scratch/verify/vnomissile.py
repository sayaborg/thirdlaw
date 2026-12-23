# ヴァルケン：ミサイルが 0 の時に撃つと、計器の下に文が出るか（検証 465 章）。X で持ちかえてから Y を押す。使い方：python3 vnomissile.py
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_bot_4800.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v); last = None
for f in range(900):
    m = bytes(e.ram()[0x7E0000]); put(0x14D4, 384); put(0x6A, 1); put(0x60, 0); q = W(m, 0x1BD2); t = W(m, q + 0x2A) if q and W(m, q) in (0xEC2D, 0xEC3A) else 0
    key = (W(m, 0x1F0), W(m, 0x1990), t)
    if key != last: print('f', f, '武器', key[0], '$1990 %04X' % key[1], '文 $81:%04X' % t if t else ''); last = key
    k = ['X'] if f in (20, 21) or f in (600, 601) or f in (640, 641) or f in (680, 681) else ['Y'] if f > 60 and f % 40 < 4 and not 590 < f < 700 else []
    e.step(k)
