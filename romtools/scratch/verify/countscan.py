# 3 作品：「1 減らしてから分かれる」所を全部拾い、抜け方（0 で抜ける＝N 回、負で抜ける＝N＋1 回）で分ける（検証 419 章）
#  使い方：python3 romtools/scratch/verify/countscan.py v|l        小さい始めの値（16 以下）を同じ欄へ入れる所が近く（前後 0x300）にあれば並べる
import sys, glob, re, collections
G = sys.argv[1]
if G == 'v':
    r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 0x8000:]
    for bk in (2, 4):
        B = r[bk * 0x8000:(bk + 1) * 0x8000]; init = collections.defaultdict(list)
        for i in range(0x7FF0):
            if B[i] == 0xA9 and B[i + 2] == 0 and B[i + 3] == 0x85: init[B[i + 4]].append((i, B[i + 1]))
        for i in range(0x7FF0):
            if B[i] == 0xC6 and B[i + 2] in (0x10, 0x30, 0xF0, 0xD0) and B[i + 1] in range(0x0C, 0x3A):
                near = sorted({v for a, v in init[B[i + 1]] if abs(a - i) < 0x200})
                print('$%02X:%04X ＋%02X %s 近くの始めの値 %s' % (0x80 + bk, 0x8000 + i, B[i + 1], {0x10: 'BPL（負で抜ける。N＋1）', 0x30: 'BMI（負で飛ぶ。N＋1）', 0xF0: 'BEQ（0 で飛ぶ。N）', 0xD0: 'BNE（0 で抜ける。N）'}[B[i + 2]], near))
else:
    import capstone
    r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); C = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN | capstone.CS_MODE_M68K_000)
    init = collections.defaultdict(list)
    for a in range(0x1C00, 0xF000, 2):
        i = next(C.disasm(r[a:a + 8], a), None)
        if i and i.mnemonic.startswith('move') and re.match(r'#\$(\w+), \$(\w+)\(a6\)', i.op_str): v, o = re.match(r'#\$(\w+), \$(\w+)\(a6\)', i.op_str).groups(); init[o].append((a, int(v, 16)))
    for a in range(0x1C00, 0xF000, 2):
        i = next(C.disasm(r[a:a + 8], a), None)
        if not i or not i.mnemonic.startswith('subq') or not i.op_str.startswith('#$1, $') or '(a6)' not in i.op_str: continue
        b = next(C.disasm(r[a + i.size:a + i.size + 6], a + i.size), None)
        if not b or b.mnemonic[:3] not in ('bpl', 'bmi', 'beq', 'bne'): continue
        o = i.op_str.split('$')[2].split('(')[0]; print('$%X ＋%s %s 近くの始めの値 %s' % (a, o, {'bpl': 'BPL（負で抜ける。N＋1）', 'bmi': 'BMI（負で飛ぶ。N＋1）', 'beq': 'BEQ（0 で飛ぶ。N）', 'bne': 'BNE（0 で抜ける。N）'}[b.mnemonic[:3]], sorted({v for q, v in init[o] if abs(q - a) < 0x200})))
