# ヴァルケン：ゆれの残り $19A6 を場面ごとに追う（検証 528 章）。使い方：python3 vshake4.py 状態,…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
for st in sys.argv[1].split(','):
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); o = []
    for f in range(121):
        m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
        if f in (0, 60, 120): o.append((f, W(0x19A6)))
        e.step([])
    print(st, '場面', W(0x19D0), '時計', W(0x19C2), '$19A6', o)
