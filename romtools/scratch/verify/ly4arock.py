"""検証 501：レイノス 4a の落ちる岩（$2AB8）の尾の、画面の中の動きと長さ（実）。使い方：python3 ly4arock.py [f 700]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from collections import Counter
from leynos_watch import emu, mem, w16, s32, D
e = emu(); e.load(open(D + 'st_stage4_play.bin', 'rb').read()); m = mem(e); hp = w16(m, 0xB044); T = {}; out = Counter(); born = Counter()
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 700):
    e.data.memory.assign(0xFF0000 + 0xB044, '>u2', hp); e.step([]); m = mem(e)
    for a in range(0xA950, 0xACC0, 0x2C):
        h = w16(m, a); t = T.get(a)
        if t and (h != t[0] or f == t[1]):
            if f - t[1] > 3: out[('%X' % t[0], '長さ', f - t[1], '1 f の動き', round((t[4] - t[2]) / (t[5] - t[1]), 2), round((t[6] - t[3]) / (t[5] - t[1]), 2))] += 1
            T.pop(a); t = None
        if h and not t: T[a] = t = [h, f, s32(m, a + 12), s32(m, a + 8), 0, f, 0]
        if t: t[4:7] = [s32(m, a + 12), f, s32(m, a + 8)]
    for a in range(0xB05C, 0xB710, 0x2C): born['%X' % w16(m, a)] += 1
print('岩の居た f', born['2AB8']); [print(v, *k) for k, v in out.most_common(14)]
