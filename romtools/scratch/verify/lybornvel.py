# レイノス：くじ・出来事で敵の枠に出た物の、出た f の画面の位置と速さ（検証 458 章）。使い方：python3 -W ignore lybornvel.py f数 状態…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); s = lambda v: v - 65536 if v & 32768 else v; C = collections.defaultdict(collections.Counter)
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); on = {}
    for f in range(int(sys.argv[1])):
        m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100)
        for a in range(0xB3A0, 0xB559, 0x2C):
            h = w16(m, a)
            if not h: on.pop(a, None); continue
            if a not in on:
                on[a] = f
                if f: C['%04X' % h, w16(m, a + 0x14) >> 8][s(w16(m, a + 0xC)), s(w16(m, a + 8)) // 16 * 16, round(s(w16(m, a + 0x1E)) + w16(m, a + 0x20) / 65536, 3), round(s(w16(m, a + 0x22)) + w16(m, a + 0x24) / 65536, 3)] += 1
            elif f - on[a] == 60 and (w16(m, a + 0x14) >> 8) < 40: e.data.memory.assign(0xFF0000 + a + 0x14, '|u1', 255)
        e.step([])
for k, v in sorted(C.items()): print(*k, '（横, 縦を 16 で丸めた値, 横の速さ, 縦の速さ）', v.most_common(4))
