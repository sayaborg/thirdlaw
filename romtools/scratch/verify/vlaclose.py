"""検証 544：LASER の太さ $1ABA と、離したあとに線が残る f・その間の傷・押し直しの受けつけ。python3 -W ignore vlaclose.py 状態 レベル [的を縦にずらす px]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]; u = lambda a: rd(a) & 0xFFFF
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def go(seq, dy=0, hold=0):
    e.load(b); W(0x68, int(sys.argv[2])); n = 0
    while rd(0x1F0) != 1 and n < 16:
        e.step(['X'] if n % 2 == 0 else [])
        for _ in range(14): W(0x14D4, 256); e.step([])
        n += 1
    for _ in range(50): W(0x14D4, 256); e.step([])
    o = []; hp = None; dm = []; f = 0
    for k, N in seq:
        for _ in range(N):
            W(0x14D4, 256); T = [a for a in range(0x1578, 0x17BC, 0x3A) if u(a) and rd(a + 10) > 0 and u(a + 8)][:1]
            for a in T: W(a + 0x22, 200 if rd(0x14D8) >= 0 else 60); W(a + 0x26, rd(0x14F0) + dy); W(a + 10, 9000)
            e.step([k] if k else []); o.append(rd(0x1ABA))
            for a in T:
                if rd(a + 10) < 9000: dm.append((f, 9000 - rd(a + 10)))
            f += 1
    return o, dm
o, dm = go([('Y', 40), ('', 24)]); print(sys.argv[1:], '太さ（押す 40 f）', o[:40], '\n  離したあと', o[40:], '傷', dm)
o, dm = go([('Y', 1), ('', 24)]); print('  1 f だけ押す', o)
o, dm = go([('Y', 40), ('', 2), ('Y', 30)]); print('  2 f 離して押し直す', o[38:])
for h in (30, 34, 36): o, dm = go([('Y', h), ('', 24)]); print(sys.argv[2], '押す', h, 'その間と後の傷', dm)
h = []
for dy in list(range(-60, 61, 3)):
    o, dm = go([('Y', 30)], dy); h.append((dy, len([d for d in dm if d[0] > 20])))
print(sys.argv[2], '当たる縦のずれ', [d for d, n in h if n][:1], [d for d, n in h if n][-1:], h)
