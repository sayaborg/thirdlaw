"""検証 546：ヴァルケンで、自機に当たるかを見る処理を呼ぶ所を、点（$84B8）・箱（$84F4）・点と全部の枠（$845A）に分け、入る傷の書き方を並べる（プ）。python3 vplayerhit.py"""
import sys, struct; sys.path[:0] = ['romtools']
import emu
r = open(emu.ROM['v'], 'rb').read(); b = r[0x10000:0x18000]; u = lambda i: struct.unpack_from('<H', b, i)[0]
for t, n in ((0x84B8, '点'), (0x84F4, '箱'), (0x845A, '点（ほかの枠も）'), (0xD044, '')):
    C = [i for i in range(len(b) - 2) if b[i] in (0x20, 0x4C) and u(i + 1) == t]
    if n: print('%s $%04X：%d か所' % (n, t, len(C)), ' '.join('%04X' % (0x8000 + i) for i in C))
