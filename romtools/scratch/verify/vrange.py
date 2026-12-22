"""検証 342：ヴァルケンで、自機の画面の位置（$14EC 横・$14F0 縦。$14CA の枠）を読んで引き算したあと、定数と比べる所を拾う（プ）。 python3 vrange.py"""
import sys, re; sys.path.insert(0, 'romtools')
import dis65816 as D
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
sg = lambda v: v - 65536 if v > 32767 else v; n = 0; last = {}
for b in (0x82, 0x84):
    o = (b & 0x7F) * 0x8000
    for i in range(0x7FF0):
        if r[o + i] in (0xAD, 0xCD, 0xED) and (r[o + i + 1] | r[o + i + 2] << 8) in (0x14EC, 0x14F0):
            a = 0x8000 + i
            if a - last.get(b, 0) < 24: last[b] = a; continue
            last[b] = a; L = [x.strip() for x in D.dis(r, b, a - (3 if r[o + i] != 0xAD else 0) if False else a, 18, stop=True)]
            T = [re.sub(r'#\$([0-9A-F]{4})', lambda m: '#%d' % sg(int(m[1], 16)), x.split('  ', 1)[-1].strip()) for x in L]
            if any(re.match(r'(CMP|ADC|SBC) #', t) for t in T):
                n += 1; print('%02X:%04X' % (b, a), ' | '.join(t.replace('$14EC', '自X').replace('$14F0', '自Y') for t in T if not re.match(r'(SEC|CLC|STZ|ASL|LSR|PH|PL|TA|TX|TY|NOP|SEP|REP)', t)))
print(n)
