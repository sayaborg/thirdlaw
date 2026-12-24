"""検証 588：ヴァルケンのひな形（$83 の 18 バイト：処理・束・印・＋6・＋8 箱・＋A 耐久・＋C 得点・＋E・＋10）を、写す命令 LDY #番地／JSR・JSL（$82:827B・$81F3 の組）と種類の表 $84:D712 から全部拾い、耐久・得点・箱を出す。
 python3 vtemplscan.py"""
import struct, re
R = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); f = lambda b, a: (b & 0x7F) * 0x8000 + a - 0x8000; W = lambda b, a: struct.unpack_from('<H', R, f(b, a))[0]
T = {}
for k in range(0, 0x80, 2):
    t = W(0x84, 0xD712 + k)
    if t >= 0x8000: T.setdefault(t, set()).add('種類 %02X' % k)
for b in (0x82, 0x84, 0x85, 0x80, 0x81):
    s = R[f(b, 0x8000):f(b, 0x8000) + 0x8000]
    for i in range(0x7FF0):
        if s[i] in (0xA0, 0xA2) and s[i + 3] in (0x20, 0x22, 0x5C, 0x4C, 0x80, 0xA5, 0x86, 0x84):
            t = s[i + 1] | s[i + 2] << 8
            if t >= 0x8000: T.setdefault(t, set()).add('%02X:%04X' % (b, 0x8000 + i))
out = []
for t, w in T.items():
    if f(3, t) + 18 > f(3, 0xFFFF): continue
    q = struct.unpack_from('<9H', R, f(3, t))
    if q[1] in (0x8283, 0x8483, 0x8583, 0x0083) and q[0] >= 0x8000 and 0 < q[5] < 20000: out.append((q[0], t, q[5], '%X' % q[6], '%04X' % q[4], sorted(w)))
for o in sorted(out): print('処理 %04X ひな形 $83:%04X 耐久 %d 得点 %s 箱 %s 出す所 %s' % (o[0], o[1], o[2], o[3], o[4], ' '.join(o[5][:4])))
