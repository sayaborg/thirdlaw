# ヴァルケン：勝手に進む画面（場面 9・16）で、押すボタンごとに自機の画面の横（+22）・向き（+0E の $4000）・処理を 30 f おきに並べる（検証 557）。使い方：python3 vautorun.py 状態… 
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
for n in sys.argv[1:]:
    st = open('assets/original/romdata/states/%s.bin' % n, 'rb').read()
    for k in ([], ['LEFT'], ['RIGHT'], ['A'], ['LEFT', 'Y'], ['LEFT', 'B']):
        e.load(st); o = []
        for f in range(181):
            e.data.memory.assign(0x7E14D4, '<u2', 250); e.step(k); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<h', m, a)[0]
            sh = [W(s + 0x22) - W(0x14EC) for s in range(0x10F0, 0x1286, 0x3A) if W(s)]
            if f % 30 == 0: o.append('%d%s%s%s' % (W(0x14EC), '左' if W(0x14D8) & 0x4000 else '右', '' if W(0x14CA) & 0xFFFF == 0x895B else '（%04X 縦%d）' % (W(0x14CA) & 0xFFFF, W(0x14F0)), ' 弾%+d' % sh[0] if sh else ''))
        print(n, '+'.join(k) or 'なし', ' '.join(o))
