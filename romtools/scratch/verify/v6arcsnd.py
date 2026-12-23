# ヴァルケン場面 6：空を落ちる物（$84:C43D）が終わる時の音 57 と、2 つ目の行列の 17 が、いつまで鳴るか。2 秒ごとの大きさ。 python3 -W ignore romtools/scratch/verify/v6arcsnd.py 状態 [秒]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
e = Emu('v'); M = e.data.memory; e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); m = bytes(e.ram()[0x7E0000]); a, b = m[0x100], m[0x12B]; q = []; w = lambda k: m[k] | m[k + 1] << 8
print('場面', w(0x19D0), '時計', w(0x19C2), '印', w(0x19DC), '$0200', w(0x200))
for f in range(60 * int(sys.argv[2] if len(sys.argv) > 2 else 40)):
    M.assign(0x7E0124, '|u1', 1); M.assign(0x7E14D4, '|u1', 255); M.assign(0x7E19DC, '|u1', 0); e.step(['Y'] if f % 20 < 4 else []); q.append(e.em.get_audio().astype(float)); m = bytes(e.ram()[0x7E0000])
    while a != m[0x100]:
        a = 4 if a == 0x13 else a + 1; print(f, '時計', w(0x19C2), '音 %02X' % m[0x100 + a]) if m[0x100 + a] in (0x17, 0x57, 0x63, 0x6C, 0x71, 0x75) else 0
    while b != m[0x12B]: b = 0x2F if b == 0x3E else b + 1; print(f, '時計', w(0x19C2), '列2 %02X' % m[0x100 + b])
    if f % 120 == 119: print(f, w(0x19D0), '時計', w(0x19C2), '大きさ', int(np.sqrt((np.concatenate(q) ** 2).mean()))); q = []
