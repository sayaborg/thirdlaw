# ヴァルケン：自機がやられた時の会話 87FA と、場面をやり直すまでの f（検証 446 章）。耐久 ＋0A と $14D4 を 0 にして待つ。会話の印は $1B7A
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<H', m, a)[0]
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); [e.step([]) for _ in range(5)]; m = bytes(e.ram()[0x7E0000]); print('==', st, '始め 1B7A', W(m, 0x1B7A), '処理 %04X' % W(m, 0x14CA), '7A', W(m, 0x7A), 'カメラ', W(m, 0x19CC)); last = None
    e.data.memory.assign(0x7E14D4, '<u2', 0xFFFF)
    for f in range(700):
        e.step(['A'] if f % 32 < 3 and f > 150 else []); m = bytes(e.ram()[0x7E0000]); k = ('%04X' % W(m, 0x14CA), W(m, 0x1B7A), W(m, 0x1FE) if W(m, 0x1FE) < 100 else '数え中')
        if k != last: print(' f', f, '処理・会話・次の場面', k, '＋32', W(m, 0x14CA + 0x32), '縦', W(m, 0x14F0)); last = k
