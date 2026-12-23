# ヴァルケン場面 10：種類 5E の出す物（処理 $82:CAEE）の、出た所と道を地図の座標で測る（検証 450.1）
import sys; sys.path.insert(0, 'romtools')
from emu import Emu
import struct
def W(m, a): return struct.unpack_from('<h', m, a)[0]
for st in sys.argv[1:]:
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); seen = {}
    for f in range(700):
        e.step(['A'] if f % 16 < 2 else []); m = bytes(e.ram()[0x7E0000])
        for a in list(range(0x1578, 0x17F6, 0x3A)):
            h = W(m, a) & 0xffff
            if h in (0xCAC4, 0xCAE3, 0xCAEE):
                p = (W(m, a + 0x22) + W(m, 0x19CC), W(m, a + 0x26) + W(m, 0x19CE)); q = seen.get((a, h))
                if q is None: print(st, f, '%04X' % a, '%04X' % h, '始め', p, 'hp', W(m, a + 0xA)); seen[(a, h)] = [f, p, p]
                q = seen[(a, h)]; q[2] = p
            else:
                for k in [k for k in seen if k[0] == a]: print('  消えた', '%04X %04X' % k, 'f', seen[k][0], '→', f, seen[k][1:]); del seen[k]
    for k, q in seen.items(): print('  残り', '%04X %04X' % k, q)
