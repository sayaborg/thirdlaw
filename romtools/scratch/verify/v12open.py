# ヴァルケン場面 12 の始まり：先に出る味方と自機の、地図の場所・音の頼み・画面を f ごとに。 python3 -W ignore romtools/scratch/verify/v12open.py [絵を書く所]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu

N = 12; e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin', 'rb').read()); out = sys.argv[1] if len(sys.argv) > 1 else ''
R = lambda: e.ram()[0x7E0000]; r = lambda a: struct.unpack_from('<h', R(), a)[0]
W = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', (v >> (8 * i)) & 255) for i in (0, 1)]
W(0x19D0, N - 1); W(0x0202, 0); W(0x01FE, 2); W(0x14D2, 0x8026); st = None; q0 = None; last = None; t0 = None
for f in range(4000):
    W(0x14D4, 256); o = e.step(['B'] if f % 24 < 2 else [])
    if st is None:
        if r(0x19D0) == N: st = f
        else: continue
    g = f - st
    if t0 is None:
        if r(0x14CA) & 0xFFFF != 0x8A92: continue
        t0 = g
    g -= t0
    if g > 1000: break
    m = bytes(R()); now = [(r(a + 0x22), r(a + 0x26)) for a in range(0x0600, 0x1A00, 2) if r(a) & 0xFFFF in (0x99CA, 0x99DC) and r(a + 2) & 0xFF == 0x83 and r(a + 2) >> 8 & 0xFF == 0x82]
    q = struct.unpack_from('<H', m, 0x100)[0]; s = ''
    if q0 is not None and q != q0: s = '音 ' + ' '.join('%02X' % m[0x100 + ((q0 + i) % 16 if q0 + i > 19 else q0 + i)] for i in range(0, (q - q0) % 16, 1))
    q0 = q; cur = (now, r(0x14EC), r(0x14F0))
    if s or g % 12 == 0 or len(now) != len(last or []): print(g, '味方', now, '自機', r(0x14EC), r(0x14F0), 'カメラ', r(0x19CC), r(0x19CE), '処理 %04X' % (r(0x14CA) & 0xFFFF), s)
    last = now
    if out and g in range(200, 1000, 40):
        try: e.shot('%s/o%03d.png' % (out, g))
        except Exception as x: print('絵', x); out = ''
