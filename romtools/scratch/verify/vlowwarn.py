# ヴァルケン：耐久を 64 未満にした時、警告の会話 $85:8805（印 $196C）が出る f を、場面ごとに見る（検証 527 章）。使い方：python3 vlowwarn.py 状態,…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
for st in sys.argv[1].split(','):
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); A = e.data.memory.assign; o = []; last = None; W = lambda m, a: struct.unpack_from('<H', m, a)[0]
    m = bytes(e.ram()[0x7E0000]); s0 = (W(m, 0x19D0), W(m, 0x196C), W(m, 0x14D4), W(m, 0x14FE))
    for f in range(600):
        if f >= 60: A(0x7E14D4, '<u2', 40); A(0x7E14FE, '<u2', 40)
        e.step([]); m = bytes(e.ram()[0x7E0000]); q = (W(m, 0x196C), W(m, 0x1A6E))
        if q != last: o.append((f,) + q); last = q
    print(st, '始め（場面・印・耐久・$34）', s0, '（f・印）', [q[:2] for q in o][:8])
