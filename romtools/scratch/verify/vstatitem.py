# ヴァルケン：敵を倒して出た箱を自機の所へ動かし、取った時に計器の下へ出る文を見る（検証 465 章）。使い方：python3 vstatitem.py [中身の番号（16 進。書くと箱の ＋2C を書きかえる）…]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
for kind in sys.argv[1:] or ['-']:
    e = Emu('v'); e.load(open('assets/original/romdata/states/st_bot_4800.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v); t = got = None
    for f in range(900):
        m = bytes(e.ram()[0x7E0000]); put(0x14D4, 200)
        if t is None:
            for s in range(0x1578, 0x17F7, 0x3A):
                if W(m, s) and W(m, s + 0x2A) == 0x93D1 and 20 < W(m, s + 0x22) < 240: put(0x19F0, 0); put(s + 10, 0); t = f; break
        else:
            for s in range(0x600, 0x1A00, 2):
                if W(m, s + 0x2A) in (0xCDDF, 0xCDE7) and W(m, s + 2) in (0x8283, 0x8483) and W(m, s) and W(m, s) != 0xE0BE:
                    if got is None: print('箱が出た f', f, '中身 %04X' % W(m, s + 0x2C)); got = 1
                    if kind != '-': put(s + 0x2C, int(kind, 16))
                    if f - t > 20: put(s + 0x22, W(m, 0x14EC)); put(s + 0x26, W(m, 0x14F0))
            q = W(m, 0x1BD2)
            if q and W(m, q) in (0xEC2D, 0xEC3A): print('  中身', kind, '取った f', f, '文 $81:%04X' % W(m, q + 0x2A), 'レベル', [W(m, 0x66 + 2 * i) for i in range(5)], '耐久', W(m, 0x14D4)); break
        e.step([])
    else: print('  中身', kind, '文は出ない')
