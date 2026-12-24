# ヴァルケンの勝手に進む画面（場面 9・16）で、跳びながら左右を押した時の、自機の画面の横と足もとの縦（検証 562 章。試作は autoair_proto.js）。使い方：python3 autoair.py 状態…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
for st in sys.argv[1:]:
    B = open('assets/original/romdata/states/%s.bin' % st, 'rb').read()
    for nm, d in (('放す', []), ('左', ['LEFT']), ('右', ['RIGHT'])):
        for jp in (0, 1):
            e.load(B); o = []
            for f in range(100):
                e.data.memory.assign(0x7E14D4, '<u2', 256); e.step((d if f >= 6 else []) + (['B'] if jp and f < 60 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<h', m, a)[0]
                if f % 10 == 0: o.append('%d,%d' % (W(0x14EC), W(0x14F0)))
            print(st, '跳ぶ' if jp else '床', nm, ' '.join(o))
