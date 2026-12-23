# レイノス：物の処理ごとに、地形を見る点のずれ ＋17（符号つき。下が＋）を実機で集める（検証 453 章）。使い方：python3 -W ignore lyprobe17.py f 状態…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
C = collections.defaultdict(collections.Counter)
for st in sys.argv[2:]:
    e = emu(); e.load(open(D + st + '.bin', 'rb').read())
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); m = mem(e)
        txt = w16(m, 0xDA1A) | w16(m, 0xDA1C); e.step(['A'] if txt and f % 16 < 3 else ['RIGHT'] if f % 200 > 60 else [])
        if f % 4: continue
        m = mem(e)
        for a in list(range(0xB030, 0xB558, 0x2C)):
            h = w16(m, a) & 0xFFFF
            if h: v = w16(m, a + 0x16) & 255; C[h][v - 256 if v > 127 else v] += 1
for h in sorted(C): print('%04X' % h, dict(C[h].most_common(4)))
