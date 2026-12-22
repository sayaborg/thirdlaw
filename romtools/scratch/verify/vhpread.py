"""検証 346：ヴァルケンの物の処理（バンク $82・$84）で、耐久（枠 ＋0A）をしきい値と比べる所（プ）。
  LDA $0A／LDA $000A,X・Y のあと 3 命令以内の CMP #、または CMP $0A。命令の形で ROM を総当たりする。"""
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
for bk in (2, 4):
    for a in range(0x7FF0):
        o = bk * 0x8000 + a
        n = 2 if r[o:o + 2] == b'\xA5\x0A' else 3 if r[o:o + 3] in (b'\xBD\x0A\x00', b'\xB9\x0A\x00') else 0
        if n and r[o + n] == 0xC9 or n and r[o + n] == 0x38 and r[o + n + 1] == 0xE9: print('%02X:%04X' % (0x80 + bk, a + 0x8000), 'しきい値', r[o + n + (1 if r[o + n] == 0xC9 else 2)] | r[o + n + (2 if r[o + n] == 0xC9 else 3)] << 8, '' if n == 2 else 'ほかの枠', r[o + n:o + n + 10].hex())
        if r[o:o + 2] == b'\xC5\x0A' and r[o + 2] in (0x90, 0xB0, 0x10, 0x30): print('%02X:%04X' % (0x80 + bk, a + 0x8000), 'CMP $0A', r[o - 5:o + 6].hex())
