# レイノス：面の経過 $8076 が止まる所（会話）と、文の番地 $DA1A が替わる所の前後に頼まれた効果音（語 $FF8088 ＝ 番号＋1）を並べる（試作 463）。使い方：python3 -W ignore romtools/scratch/verify/lytalksnd.py f の数 状態…
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu()
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); m = mem(e); t = w16(m, 0x8076); pv = w16(m, 0x8088); frz = 0; o = []; ptr = None
    for f in range(int(sys.argv[1])):
        e.step(['A'] if frz > 90 and f % 32 < 3 else ['RIGHT']); m = mem(e); q = w16(m, 0x8076); v = w16(m, 0x8088)
        if q == t: frz += 1
        else:
            if frz >= 8: o.append('%d 終' % f)
            frz = 0
        if frz == 8: o.append('%d 止' % (f - 7))
        if v and v != pv: o.append('%d♪%02x%s' % (f, v - 1, '（止まり中）' if frz else ''))
        d = w16(m, 0xDA1A) << 16 | w16(m, 0xDA1C)
        if d != ptr: o.append('%d 文%X' % (f, d)); ptr = d
        t = q; pv = v
    print(st, ' '.join(o)[:900])
