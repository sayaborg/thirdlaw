# 10 進の持ち方（BCD）の数を触る所を洗い出す（検証 322 章）。使い方：python3 romtools/scratch/verify/bcdscan.py l|v
#  l：レイノス（68000 の abcd・sbcd。すぐ前の命令も出す）。v：ヴァルケン（65816 の SED〜CLD の間の番地）
import sys, glob, re, subprocess
if sys.argv[1] == 'l':
    from capstone import Cs, CS_ARCH_M68K, CS_MODE_M68K_000
    R = open(glob.glob('/home/claude/rom/leynos/*.md')[0], 'rb').read(); md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000)
    for a in range(0x200, 0x18000, 2):
        w = R[a] << 8 | R[a + 1]
        if w & 0xF1F0 in (0xC100, 0x8100):
            i = next(md.disasm(R[a:a + 4], a), None)
            if i is None: continue
            pre = [j.mnemonic + ' ' + j.op_str for j in md.disasm(R[a - 8:a], a - 8)]
            print('%05X %s %s | 前 %s' % (a, i.mnemonic, i.op_str, ' ; '.join(pre[-2:])))
else:
    R = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read()
    for b in range(0x80, 0x88):
        for o in range(0x8000):
            p = ((b & 0x7F) << 15) | o
            if R[p] != 0xF8: continue
            out = subprocess.run(['python3', 'romtools/dis65816.py', '%02X' % b, '%04X' % (0x8000 + o), '26', 'go'], capture_output=True, text=True).stdout.split('\n')
            t = [l.split(None, 1)[1].strip() for l in out if ' ' in l.strip()]
            if 'CLD' in t[:26] and any(re.match('(ADC|SBC)', x) for x in t[:t.index('CLD')]): print('%02X:%04X' % (b, 0x8000 + o), ' ; '.join(t[:t.index('CLD') + 1]))
