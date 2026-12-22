"""検証 347：ヴァルケン（バンク $82・$84）で、ほかの枠の耐久（$000A,X／$000A,Y）に書く所（STA・DEC・INC・STZ）と、その前の 8 命令ぶんの語（プ）。"""
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
K = {b'\x9D\x0A\x00': 'STA X', b'\x99\x0A\x00': 'STA Y', b'\xDE\x0A\x00': 'DEC X', b'\xFE\x0A\x00': 'INC X', b'\x9E\x0A\x00': 'STZ X'}
for bk in (2, 4):
    for a in range(8, 0x7FF0):
        o = bk * 0x8000 + a; k = K.get(r[o:o + 3])
        if k: print('%02X:%04X' % (0x80 + bk, a + 0x8000), k, r[o - 14:o].hex(), '|', r[o + 3:o + 9].hex())
