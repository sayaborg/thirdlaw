# ヴァルケン：音楽を止めたまま場面を進め、鳴り続ける音の大きさ（1 秒ごと）と、2 つの行列に入った番号のうち止める・続く物（17・57・63・71・75・77・7F）を並べる（試作 464）
#  使い方：python3 -W ignore romtools/scratch/verify/vroar.py 秒 状態…
import sys; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
e = Emu('v'); M = e.data.memory
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); M.assign(0x7E0124, '|u1', 1); m = bytes(e.ram()[0x7E0000]); a, b = m[0x100], m[0x12B]; o = []
    for s in range(int(sys.argv[1])):
        q = []
        for f in range(60):
            M.assign(0x7E14D4, '|u1', 255); e.step(['Y'] if f % 20 < 4 else ['RIGHT'] if f < 30 else ['LEFT']); q.append(e.em.get_audio().copy()); m = bytes(e.ram()[0x7E0000])
            while a != m[0x100]:
                a = 4 if a == 0x13 else a + 1; n = m[0x100 + a]
                if n in (0x17, 0x57, 0x63, 0x71): o.append('♪%02X' % n)
            while b != m[0x12B]: b = 0x2F if b == 0x3E else b + 1; o.append('列2:%02X' % m[0x100 + b])
        o.append('%d(場%d %d)' % (np.sqrt((np.concatenate(q).astype(float) ** 2).mean()), m[0x19D0], m[0x19C2] | m[0x19C3] << 8))
    print(st, ' '.join(o))
