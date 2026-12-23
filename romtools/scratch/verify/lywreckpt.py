# レイノス：残骸になる敵（$31F6 → $3376、$576A → $57DC）を倒し、倒した f と残骸が終わる f で、点（$808E〜、BCD）と倒した数 $B736 が何回増えるかを数える（検証 523 章。520.3 はプだけ）。残骸になるのは時計 $804C の下 2 ビットが 0 の時なので、倒す f にその値を選ぶ
#  使い方：python3 -W ignore romtools/scratch/verify/lywreckpt.py 状態（.bin なし）…
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
e = emu(); H = {0x31F6: 0x3376, 0x576A: 0x57DC}; ST = {}
def wb(a, v): e.data.memory.assign(0xFF0000 + a, '>u1', v & 255)
for st in sys.argv[1:]:
    e.load(open(D + st + '.bin', 'rb').read()); n = 0; f = 0; seen = set()
    while f < 5000 and n < 4:
        wb(0xB044, 9); e.step([] if f % 3 else ['RIGHT']); f += 1; m = mem(e); a = next((a for a in SLOTS if w16(m, a) in H), None); seen |= {w16(m, s) for s in SLOTS}
        if a is None or f % 2: continue
        h = w16(m, a); L = lambda: (int('%04X%04X' % (w16(m, 0x808E), w16(m, 0x8090))), w16(m, 0xB736)); p0 = L(); t0 = w16(m, 0x804C); wb(a + 0x14, 0xFF); hs = [h]; log = []; p = p0; life = None; pt = w16(m, a + 0x18)
        for k in range(90):
            wb(0xB044, 9); e.step([]); f += 1; m = mem(e); q = w16(m, a); r = L()
            if r != p: log.append('%d f 目に 点＋%d 数＋%d' % (k, r[0] - p[0], r[1] - p[1])); p = r
            if q != hs[-1]: hs.append(q); log.append('%d f 目に %X' % (k, q))
            if q == 0: break
        n += 1; print(st, 'f%d 時計の下 2 ビット %d 点の欄 %X' % (f, t0 & 3, pt), '→'.join('%X' % x for x in hs), ' / '.join(log), flush=True)
    if not n: print(st, '出ない')
