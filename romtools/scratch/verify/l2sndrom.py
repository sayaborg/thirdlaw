# レイノス2：状態から f 数だけ進め、頼まれた効果音の番号を 1000 f あたりで数える。開発版の側は l2snddev.js。 python3 l2sndrom.py f数 状態 …（ボタンは KEYS=RIGHT,B のように渡す）
import sys, os, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
N = int(sys.argv[1]); K = [k for k in os.environ.get('KEYS', '').split(',') if k]; e = Sat(); e.run(2); w16 = lambda a, v: (e.poke8(a, v >> 8 & 255), e.poke8(a + 1, v & 255))
for st in sys.argv[2:]:
    e.load(open(SATURN_SAVE / (st + '.st'), 'rb').read()); e.run(1); c = collections.Counter()
    for f in range(N):
        w16(0x060189A8, 700)
        for q in range(8): w16(0x06004DB4 + 4 * q, 0x28)
        e.step(K if f % 40 < 20 else [k for k in K if k != 'B'])
        for q in range(8):
            v = e.peek16(0x06004DB4 + 4 * q)
            if v != 0x28: c['%02x' % v] += 1
    print(st, ' '.join('%s:%.1f' % (k, 1000 * v / N) for k, v in sorted(c.items())), flush=True)
