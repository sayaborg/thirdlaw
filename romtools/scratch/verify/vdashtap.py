"""検証 543：ヴァルケンで、走るボタンを使わず左右を押し直した時に走り出すか（$82:9458〜9474。実）。python3 -W ignore vdashtap.py [状態 …]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
for st in sys.argv[1:] or ('st_after11b', 'st_sc12_play', 'st_s3_in'):
    b = open(S + st + '.bin', 'rb').read()
    for n, seq in (('歩き続ける', [('R', 60)]), ('歩く→1f離す→押す', [('R', 40), ('', 1), ('R', 30)]), ('2f離す', [('R', 40), ('', 2), ('R', 30)]), ('4f離す', [('R', 40), ('', 4), ('R', 30)]), ('8f離す', [('R', 40), ('', 8), ('R', 30)]), ('短く2回', [('R', 4), ('', 3), ('R', 30)]), ('逆へ', [('R', 40), ('L', 30)]), ('A', [('R', 10), ('RA', 30)])):
        e.load(b); mx = 0; o = None; f = 0; pv = 0
        for k, N in seq:
            for _ in range(N):
                e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
                e.step([{'R': 'RIGHT', 'L': 'LEFT', 'A': 'A'}[c] for c in k]); m = bytes(e.ram()[0x7E0000]); f += 1
                h = struct.unpack_from('<H', m, 0x14CA)[0]; v = struct.unpack_from('<h', m, 0x14E3)[0] / 256
                if 0x8957 <= h < 0x89CD and o is None: o = (f, round(pv, 2))
                pv = v; mx = max(mx, abs(v))
        print(st, n, '走り出す（f, 直前の速さ）', o, '最大の速さ %.2f' % mx, '処理 %04X' % h)
