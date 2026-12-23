# レイノス：物の位置（枠の ＋8 縦・＋$C 横）へ、決まった数を直に足し引きする命令（ADDQ・SUBQ・ADDI・SUBI の .w／.l、行き先 8(An)・$C(An)）を拾い、番地の近くが文書と src に出てくるかを付ける（検証 463 章）。使い方：python3 lyposwrite.py
import re, glob, struct
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); T = ''.join(open(f).read() for f in glob.glob('docs/**/*.md', recursive=True) + glob.glob('src/*.js')); A = sorted({int(x, 16) for x in re.findall(r'\$([0-9A-F]{4,5})\b', T)}); W = lambda a: struct.unpack_from('>H', r, a)[0]
for a in range(0x400, 0x20000, 2):
    w = W(a); n = None
    if w & 0xF000 == 0x5000 and w >> 3 & 7 == 5 and w >> 6 & 3 in (1, 2): n, d, op = (w >> 9 & 7) or 8, W(a + 2), 'SUBQ' if w & 0x100 else 'ADDQ'; ln = w >> 6 & 3
    elif w & 0xFF38 in (0x0628, 0x0428) and w >> 6 & 3 in (1, 2): ln = w >> 6 & 3; n = W(a + 2) if ln == 1 else W(a + 2) << 16 | W(a + 4); d = W(a + 4 if ln == 1 else a + 6); op = 'ADDI' if w & 0x200 else 'SUBI'
    if n is None or d not in (8, 0xC): continue
    lo = [x for x in A if a - 0x60 <= x <= a]; print('$%05X' % a, op, '.w' if ln == 1 else '.l', n if ln == 1 else '%.3f px' % (n / 65536), '縦' if d == 8 else '横', '文書 ' + ' '.join('$%04X' % x for x in lo[-2:]) if lo else '無')
