# 番地（主記憶の 16 ビット）を書く命令を ROM から全部拾う（検証 422 章）。命令の並びは仮定せず、機械語の形だけで見る（データの中の偶然の一致も出る）
#  使い方：python3 romtools/scratch/verify/writers.py v|l 番地（16 進）…
import sys, glob
G = sys.argv[1]; T = [int(x, 16) for x in sys.argv[2:]]
if G == 'v':
    r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 0x8000:]
    OP = {0x8D: 'STA', 0x8E: 'STX', 0x8C: 'STY', 0x9C: 'STZ', 0xCE: 'DEC', 0xEE: 'INC', 0x9D: 'STA ,X', 0x99: 'STA ,Y', 0x9E: 'STZ ,X', 0xDE: 'DEC ,X', 0xFE: 'INC ,X', 0x0C: 'TSB', 0x1C: 'TRB', 0x0E: 'ASL', 0x4E: 'LSR'}
    for t in T:
        for i in range(len(r) - 3):
            if r[i + 1] | r[i + 2] << 8 == t and (r[i] in OP or r[i] == 0x8F and r[i + 3] == 0x7E):
                bk = i // 0x8000
                if bk < 8: print('%04X' % t, '$%02X:%04X' % (0x80 + bk, 0x8000 + i % 0x8000), OP.get(r[i], 'STA 長'))
else:
    import capstone, re
    r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); C = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN | capstone.CS_MODE_M68K_000)
    for a in range(0x400, 0x18000, 2):
        i = next(C.disasm(r[a:a + 10], a), None)
        if not i: continue
        for t in T:
            k = '$%x' % t
            if re.search(r'\$(ffff)?%x\.[wl]' % t, i.op_str) and not i.mnemonic.startswith(('tst', 'cmp', 'btst')) and (i.op_str.split(', ')[-1].startswith(('$%x' % t, '$ffff%x' % t)) or i.mnemonic.startswith(('lea', 'movea', 'clr'))): print('%04X' % t, '$%X' % a, i.mnemonic, i.op_str)
            elif re.search(r'#\$(ffff)?%x, a' % t, i.op_str): print('%04X' % t, '$%X' % a, i.mnemonic, i.op_str)
