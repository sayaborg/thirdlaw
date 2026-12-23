"""ヴァルケン：会話の文を送っていき、音 10（会話の窓が開く音）・63 と、窓の印 $1B9C・$1B8A の動きを出す（試作 463）
  python3 -W ignore romtools/scratch/verify/vtalksnd.py f の数 状態…"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); ram = lambda: bytes(e.ram()[0x7E0000])
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); w0 = ram()[0x100]; o = []; old = None
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4, '|u1', 255); e.step(['A'] if f % 40 == 39 else []); m = ram(); w1 = m[0x100]
        k = (m[0x1B9C], m[0x1B8A], m[0x1B82] | m[0x1B83] << 8)
        if k != old: o.append('%d 印%s' % (f, k)); old = k
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; o.append('%d♪%02x' % (f, m[0x100 + w0]))
    print(st, ' '.join(x for x in o if '印' in x or x[-2:] in ('10', '63', '11', '0f', '14')))
