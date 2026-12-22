# ヴァルケン：PUNCH を持つ時の腕の向き $14FB と、殴った弾の速さ（検証 374 章）。VULCAN で同じ入力をした時と比べる
# 使い方：python3 romtools/scratch/verify/vpunchaim.py [状態]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
import os
st = sys.argv[1] if len(sys.argv) > 1 else 'st_s2_right_bot'
p = [d + '/' + st + '.bin' for d, _, fs in os.walk('assets/original/romdata/states') if st + '.bin' in fs][0]; e = Emu('v')
W = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda r, a: struct.unpack_from('<h', r, a)[0]
for wp in (0, 3):
    for key in ('UP', 'DOWN'):
        e.load(open(p, 'rb').read()); w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '|u1', v); _ = 0
        w(0x6C, 3 if wp == 3 else 0)
        for i in range(1, 5): w(0x66 + 2 * i, 1 if i == wp else 0)
        n = 0
        while wp and W(e.ram()[0x7E0000], 0x1974) != wp and n < 300: w(0x14D4, 200); e.step(['X'] if n % 20 == 0 else []); n += 1
        for _ in range(70): w(0x14D4, 200); e.step([])
        arm = []; shot = []; seen = set()
        for f in range(110):
            w(0x14D4, 200); w(0x14D5, 0); e.step([key] + (['Y'] if f >= 60 and f % 25 < 3 else [])); r = e.ram()[0x7E0000]; arm.append(r[0x14FB])
            for s in range(0x112A, 0x1286, 0x3A):
                if W(r, s) and s not in seen: shot.append((f, '%04X' % W(r, s), S(r, s + 0x1A) + W(r, s + 0x18) / 65536, S(r, s + 0x1E) + W(r, s + 0x1C) / 65536))
                seen.add(s) if W(r, s) else seen.discard(s)
        print('武器', wp, '働く', W(r, 0x1974), key, '腕', arm[::8], '弾', [(a, b, round(c, 2), round(d, 2)) for a, b, c, d in shot][:5])
