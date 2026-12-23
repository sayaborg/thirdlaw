"""検証 544：LASER を離し、力が満ちる前に押し直すと、残りの力ですぐ光るか（319 章のプだけの所）。python3 -W ignore vlarepress.py 状態 レベル"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
lit = lambda: any(struct.unpack_from('<H', e.ram()[0x7E0000], a)[0] for a in range(0x10F0, 0x1286, 0x3A))
for gap in (3, 8, 12, 20, 30, 45):
    e.load(b); W(0x68, int(sys.argv[2])); n = 0
    while rd(0x1F0) != 1 and n < 16:
        e.step(['X'] if n % 2 == 0 else [])
        for _ in range(14): W(0x14D4, 256); e.step([])
        n += 1
    for _ in range(60): W(0x14D4, 256); e.step([])
    p0 = rd(0x5E)
    for _ in range(80): W(0x14D4, 256); e.step(['Y'])
    p1 = rd(0x5E)
    for _ in range(gap): W(0x14D4, 256); e.step([])
    p2 = rd(0x5E); on = None
    T = []
    for f in range(60):
        W(0x14D4, 256); c = rd(0x19C2); e.step(['Y']); q = rd(0x5E)
        if q != (T[-1][1] if T else p2): T.append((f, q, rd(0x19C2)))
        if on is None and lit(): on = f
    print(sys.argv[1], 'レベル', sys.argv[2], '離す', gap, 'f：力', p0, '→', p1, '→', p2, '線の枠が埋まった f', on, '力が変わった (f, 力, 時計)', T[:3])
